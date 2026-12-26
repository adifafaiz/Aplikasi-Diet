import { FOOD_DATABASE } from '../data/foods';
import {
  ChatMessage,
  MealEntry,
  NutritionAnalysis,
  NutritionValues,
  ScanFoodComponent,
  ScanResult,
  UserProfile,
} from '../types';
import { createId } from './date';

const GEMINI_MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.0-flash'];

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const brace = text.match(/\{[\s\S]*\}/);
  return brace ? brace[0] : text;
}

async function callGeminiWithFallback(
  apiKey: string,
  body: Record<string, unknown>
): Promise<{ json: Record<string, unknown>; model: string }> {
  let lastError = 'Gagal menghubungi Gemini AI.';

  for (const model of GEMINI_MODELS) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    if (res.ok) {
      const json = (await res.json()) as Record<string, unknown>;
      return { json, model };
    }

    const errBody = await res.json().catch(() => null);
    const errMsg =
      (errBody as { error?: { message?: string } } | null)?.error?.message ||
      `HTTP ${res.status}`;

    // Auth / invalid key errors fail immediately (no point trying other models)
    if (res.status === 400 && /api[_ ]?key/i.test(errMsg)) {
      throw new Error('API Key Gemini tidak valid. Periksa kembali key kamu.');
    }
    if (res.status === 403) {
      throw new Error('Akses Gemini API ditolak. Pastikan API Key aktif & diizinkan.');
    }

    // Try next model on 404 / deprecated / unavailable model
    if (res.status === 404 || res.status === 400) {
      lastError = `Model ${model}: ${errMsg}`;
      continue;
    }

    if (res.status === 429) {
      lastError = 'Kuota Gemini API sedang penuh (rate limit). Coba sebentar lagi.';
      continue;
    }

    throw new Error(`Gemini AI error (${res.status}): ${errMsg}`);
  }

  throw new Error(lastError);
}

export function sumComponents(items: ScanFoodComponent[]): NutritionValues {
  return items
    .filter((i) => i.selected)
    .reduce<NutritionValues>(
      (acc, i) => ({
        calories: Math.round(acc.calories + i.calories),
        protein: Number((acc.protein + i.protein).toFixed(1)),
        carbs: Number((acc.carbs + i.carbs).toFixed(1)),
        fat: Number((acc.fat + i.fat).toFixed(1)),
        fiber: Number((acc.fiber + i.fiber).toFixed(1)),
        sugar: Number((acc.sugar + i.sugar).toFixed(1)),
        sodium: Math.round(acc.sodium + i.sodium),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 }
    );
}

export async function checkImageQuality(
  dataUrl: string
): Promise<{ brightness: number; isTooDark: boolean; isTooBright: boolean }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 96;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ brightness: 128, isTooDark: false, isTooBright: false });
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        let total = 0;
        const count = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }
        const brightness = Math.round(total / Math.max(1, count));
        resolve({
          brightness,
          isTooDark: brightness < 42,
          isTooBright: brightness > 238,
        });
      } catch {
        resolve({ brightness: 128, isTooDark: false, isTooBright: false });
      }
    };
    img.onerror = () => resolve({ brightness: 128, isTooDark: false, isTooBright: false });
    img.src = dataUrl;
  });
}

export async function createThumbnailDataUrl(dataUrl: string, maxDim = 240): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function resizeUploadedImage(file: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const rawUrl = String(reader.result);
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function analyzeFoodPhotoWithGemini(
  dataUrl: string,
  apiKey: string,
  userHint?: string
): Promise<ScanResult> {
  const base64Match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!base64Match) {
    throw new Error('Format foto tidak valid.');
  }
  const mimeType = base64Match[1];
  const base64Data = base64Match[2];

  const hintText = userHint?.trim()
    ? `\nCatatan tambahan dari pengguna (UTAMAKAN info ini untuk porsi/cara masak): "${userHint.trim()}"`
    : '';

  const prompt = `Kamu adalah ahli gizi klinis Indonesia yang sangat teliti dalam menghitung porsi makanan dari foto.
Tugas:
1. Pastikan apakah foto benar-benar berisi makanan atau minuman yang bisa dikonsumsi. Jika BUKAN makanan/minuman atau terlalu buram/gelap sehingga tidak bisa dikenali, set "isFood": false.
2. Jika berisi makanan/minuman, PECAH setiap komponen yang terlihat di piring/gelas (mis. Nasi Putih, Ayam Bakar Dada, Sambal, Lalapan, Kuah Soto, Telur, Minyak Goreng terlihat, dll.) beserta estimasi berat (gram/ml) dan nilai gizi realistis per komponen berdasarkan standar TKPI / USDA.
3. Perhatikan cara masak (goreng vs bakar vs rebus vs santan) karena sangat memengaruhi kalori & lemak. Jangan asal menebak jika kurang yakin—tulis estimasi jujur dan tingkat confidence realistis.${hintText}

Kembalikan HANYA JSON valid dengan format persis:
{
  "isFood": true,
  "name": "nama hidangan utama dalam Bahasa Indonesia",
  "servingLabel": "estimasi total porsi (mis. 1 piring ~340g)",
  "emoji": "1 emoji relevan",
  "confidence": 85,
  "warning": "kosongkan string jika foto jelas, atau peringatan singkat jika porsi tertutup/kurang terang",
  "items": [
    {
      "name": "Nasi Putih",
      "grams": 150,
      "calories": 195,
      "protein": 4.0,
      "carbs": 42.0,
      "fat": 0.4,
      "fiber": 0.6,
      "sugar": 0.1,
      "sodium": 2
    }
  ],
  "summary": "ringkasan 1 kalimat singkat isi makanan & perkiraan kalori",
  "excesses": ["poin zat yang cenderung berlebih (kosongkan [] jika tidak ada)"],
  "deficiencies": ["poin zat yang kurang (kosongkan [] jika tidak ada)"],
  "recommendation": "saran praktis 1 kalimat agar lebih sehat"
}`;

  const { json } = await callGeminiWithFallback(apiKey, {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
    },
  });

  const candidates = json.candidates as
    | Array<{ content?: { parts?: Array<{ text?: string }> } }>
    | undefined;
  const rawText = candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Respons Gemini AI kosong. Coba ambil foto lebih dekat dan terang.');
  }

  const parsed = JSON.parse(extractJson(rawText)) as {
    isFood?: boolean;
    name?: string;
    servingLabel?: string;
    emoji?: string;
    confidence?: number;
    warning?: string;
    items?: Array<Partial<ScanFoodComponent>>;
    calories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
    fiber?: number;
    sugar?: number;
    sodium?: number;
    summary?: string;
    excesses?: string[];
    deficiencies?: string[];
    recommendation?: string;
  };

  if (parsed.isFood === false) {
    return {
      isFood: false,
      name: 'Bukan Makanan / Tidak Jelas',
      servingLabel: '-',
      emoji: '❓',
      confidence: 0,
      items: [],
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
      summary: parsed.summary || 'AI tidak dapat mengenali makanan yang jelas pada foto ini.',
      warning:
        parsed.warning ||
        'Pastikan foto menampilkan makanan dari jarak cukup dekat dengan pencahayaan terang.',
      excesses: [],
      deficiencies: [],
      recommendation: 'Silakan foto ulang atau tambahkan catatan jenis makanannya.',
      mode: 'gemini',
    };
  }

  const items: ScanFoodComponent[] = Array.isArray(parsed.items)
    ? parsed.items
        .filter((it) => it && it.name)
        .map((it) => ({
          id: createId('cmp'),
          name: String(it.name),
          grams: Math.max(1, Math.round(Number(it.grams || 50))),
          calories: Math.max(0, Math.round(Number(it.calories || 0))),
          protein: Math.max(0, Number(Number(it.protein || 0).toFixed(1))),
          carbs: Math.max(0, Number(Number(it.carbs || 0).toFixed(1))),
          fat: Math.max(0, Number(Number(it.fat || 0).toFixed(1))),
          fiber: Math.max(0, Number(Number(it.fiber || 0).toFixed(1))),
          sugar: Math.max(0, Number(Number(it.sugar || 0).toFixed(1))),
          sodium: Math.max(0, Math.round(Number(it.sodium || 0))),
          selected: true,
        }))
    : [];

  const totals: NutritionValues =
    items.length > 0
      ? sumComponents(items)
      : {
          calories: Math.max(0, Math.round(Number(parsed.calories || 250))),
          protein: Math.max(0, Number(Number(parsed.protein || 10).toFixed(1))),
          carbs: Math.max(0, Number(Number(parsed.carbs || 30).toFixed(1))),
          fat: Math.max(0, Number(Number(parsed.fat || 8).toFixed(1))),
          fiber: Math.max(0, Number(Number(parsed.fiber || 2).toFixed(1))),
          sugar: Math.max(0, Number(Number(parsed.sugar || 4).toFixed(1))),
          sodium: Math.max(0, Math.round(Number(parsed.sodium || 350))),
        };

  return {
    isFood: true,
    name: parsed.name || (items[0]?.name ? `Piring: ${items[0].name}` : 'Makanan Terdeteksi'),
    servingLabel:
      parsed.servingLabel ||
      (items.length > 0
        ? `1 porsi (~${items.reduce((s, i) => s + i.grams, 0)}g)`
        : '1 porsi estimasi'),
    emoji: parsed.emoji || '🍽️',
    confidence: Math.min(98, Math.max(30, Math.round(Number(parsed.confidence || 80)))),
    warning: parsed.warning ? String(parsed.warning).trim() || undefined : undefined,
    items,
    ...totals,
    summary: parsed.summary || `Terdeteksi ${parsed.name || 'makanan'} (${totals.calories} kkal).`,
    excesses: Array.isArray(parsed.excesses) ? parsed.excesses.slice(0, 3) : [],
    deficiencies: Array.isArray(parsed.deficiencies) ? parsed.deficiencies.slice(0, 3) : [],
    recommendation:
      parsed.recommendation || 'Cek rincian komponen di bawah dan sesuaikan porsi bila perlu.',
    mode: 'gemini',
  };
}

export function buildFoodScanResultFromDb(foodId: string): ScanResult {
  const item = FOOD_DATABASE.find((f) => f.id === foodId) || FOOD_DATABASE[0];
  const excesses: string[] = [];
  const deficiencies: string[] = [];

  if (item.calories >= 350) excesses.push(`Kalori cukup tinggi (${item.calories} kkal/porsi)`);
  if (item.sugar >= 15) excesses.push(`Gula tinggi (${item.sugar}g), berisiko picu lonjakan gula darah`);
  if (item.sodium >= 700) excesses.push(`Natrium tinggi (${item.sodium}mg), kurangi kuah/kecap tambahan`);
  if (item.fat >= 15) excesses.push(`Lemak cukup tinggi (${item.fat}g), kemungkinan dari minyak/santan`);

  if (item.protein < 10) deficiencies.push('Protein masih rendah, pertimbangkan tambah telur/ayam/tempe');
  if (item.fiber < 3) deficiencies.push('Serat kurang, lengkapi dengan sayur hijau atau buah');

  const recommendation =
    excesses.length > 0 && deficiencies.length > 0
      ? 'Nikmati secukupnya (bisa 3/4 porsi) dan imbangi dengan lauk tinggi protein atau sayur segar.'
      : deficiencies.length > 0
      ? `Menu cukup aman, tambahkan ${item.protein < 10 ? 'sumber protein' : 'sayur/buah berserat'} agar lebih seimbang.`
      : 'Pilihan makanan sehat & seimbang! Cocok mendukung target dietmu.';

  return {
    isFood: true,
    name: item.name,
    servingLabel: item.servingLabel,
    emoji: item.emoji,
    confidence: 100,
    items: [
      {
        id: createId('cmp'),
        name: item.name,
        grams: item.servingGrams,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        fiber: item.fiber,
        sugar: item.sugar,
        sodium: item.sodium,
        selected: true,
      },
    ],
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    fiber: item.fiber,
    sugar: item.sugar,
    sodium: item.sodium,
    summary: `Data akurat dari database makanan Indonesia (${item.servingGrams}g).`,
    excesses,
    deficiencies,
    recommendation,
    mode: 'lokal',
  };
}

export async function askNutritionAI(
  question: string,
  analysis: NutritionAnalysis,
  meals: MealEntry[],
  profile: UserProfile,
  history: ChatMessage[]
): Promise<{ text: string; mode: 'lokal' | 'gemini' }> {
  const apiKey = profile.geminiApiKey.trim();

  if (apiKey) {
    try {
      const mealList =
        meals.length > 0
          ? meals
              .map(
                (m) =>
                  `- ${m.mealType}: ${m.name} (${m.calories} kkal, P ${m.protein}g, K ${m.carbs}g, L ${m.fat}g, Serat ${m.fiber}g, Gula ${m.sugar}g, Natrium ${m.sodium}mg)`
              )
              .join('\n')
          : 'Belum ada makanan tercatat hari ini.';

      const systemContext = `Kamu adalah Ahli Gizi & Pelatih Diet Sehat berbahasa Indonesia bernama Asisten Iron Healty.
Profil pengguna: ${profile.name}, ${profile.age} th, BB ${profile.weightKg}kg (target ${profile.targetWeightKg}kg), TB ${profile.heightCm}cm, tujuan: ${
        profile.goal === 'lose' ? 'turun berat badan' : profile.goal === 'gain' ? 'naik massa otot' : 'jaga berat badan'
      }.
Target harian: ${analysis.targets.calories} kkal, Protein ${analysis.targets.protein}g, Karbo ${analysis.targets.carbs}g, Lemak ${analysis.targets.fat}g, Serat ${analysis.targets.fiber}g, Gula maks ${analysis.targets.sugar}g, Natrium maks ${analysis.targets.sodium}mg.
Konsumsi hari ini: ${analysis.totals.calories} kkal, Protein ${analysis.totals.protein}g, Karbo ${analysis.totals.carbs}g, Lemak ${analysis.totals.fat}g, Serat ${analysis.totals.fiber}g, Gula ${analysis.totals.sugar}g, Natrium ${analysis.totals.sodium}mg.
Daftar makanan hari ini:
${mealList}

Jawab singkat, hangat, terstruktur dengan poin mudah dibaca di layar HP. Jangan mendiagnosis penyakit medis serius.`;

      const recent = history.slice(-6).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }],
      }));

      const { json } = await callGeminiWithFallback(apiKey, {
        contents: [
          { role: 'user', parts: [{ text: systemContext }] },
          { role: 'model', parts: [{ text: 'Siap! Saya akan membantu dengan data nutrisi hari ini.' }] },
          ...recent,
          { role: 'user', parts: [{ text: question }] },
        ],
      });

      const candidates = json.candidates as
        | Array<{ content?: { parts?: Array<{ text?: string }> } }>
        | undefined;
      const text = candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return { text: text.trim(), mode: 'gemini' };
    } catch {
      // Fall back gracefully to local engine
    }
  }

  // Smart local reasoning engine (works offline & without API key)
  const q = question.toLowerCase();
  const { totals, targets, excesses, deficiencies, score, suggestions } = analysis;
  const remaining = Math.round(targets.calories - totals.calories);

  if (q.includes('berlebih') || q.includes('kelebihan') || q.includes('terlalu')) {
    if (excesses.length === 0) {
      return {
        mode: 'lokal',
        text: `Kabar baik! Saat ini belum ada zat gizi yang berlebihan dari catatan makananmu (${Math.round(
          totals.calories
        )}/${targets.calories} kkal, gula ${Math.round(totals.sugar)}g, natrium ${totals.sodium}mg). Tetap pertahankan porsi seimbang ya!`,
      };
    }
    return {
      mode: 'lokal',
      text: `Dari data hari ini, yang perlu diwaspadai:\n${excesses
        .map((e) => `• ${e.nutrient}: ${e.detail}`)
        .join('\n')}\n\nSaran cepat: perbanyak minum air putih & pilih menu rebus/bakar di jam makan berikutnya.`,
    };
  }

  if (q.includes('kurang') || q.includes('defisit') || q.includes('butuh apa')) {
    if (deficiencies.length === 0) {
      return {
        mode: 'lokal',
        text: `Nutrisi utamamu hari ini sudah cukup terpenuhi! Skor gizi harianmu ${score}/100. Pastikan saja tidur cukup 7–8 jam dan tetap aktif bergerak.`,
      };
    }
    return {
      mode: 'lokal',
      text: `Yang masih kurang hari ini:\n${deficiencies
        .map((d) => `• ${d.nutrient}: ${d.detail}`)
        .join('\n')}\n\nRekomendasi mudah:\n${suggestions
        .slice(0, 2)
        .map((s) => `${s.emoji} ${s.name} (~${s.calories} kkal) — ${s.reason}`)
        .join('\n')}`,
    };
  }

  if (
    q.includes('menu') ||
    q.includes('rekomendasi') ||
    q.includes('makan malam') ||
    q.includes('sarapan') ||
    q.includes('saran')
  ) {
    const budget = Math.max(200, Math.min(550, remaining > 150 ? remaining : 300));
    const picks = FOOD_DATABASE.filter(
      (f) =>
        f.calories <= budget * 0.7 &&
        (f.tags.includes('sehat') || f.tags.includes('serat') || f.tags.includes('tinggi protein'))
    ).slice(0, 3);
    return {
      mode: 'lokal',
      text: `Dengan sisa kuota sekitar ${remaining > 0 ? remaining : 0} kkal, ini rekomendasi menu sehat di kisaran ≤${budget} kkal:\n${picks
        .map((p) => `${p.emoji} ${p.name} — ${p.calories} kkal (Protein ${p.protein}g, Serat ${p.fiber}g)`)
        .join('\n')}\n\nTips: makan perlahan & hindari minuman manis tambahan.`,
    };
  }

  if (
    q.includes('nasi goreng') ||
    q.includes('gorengan') ||
    q.includes('mie') ||
    q.includes('martabak') ||
    q.includes('kopi')
  ) {
    const matched = FOOD_DATABASE.find((f) => q.includes(f.name.toLowerCase().split(' ')[0]));
    if (matched) {
      const fits = totals.calories + matched.calories <= targets.calories;
      return {
        mode: 'lokal',
        text: `${matched.emoji} ${matched.name} mengandung sekitar ${matched.calories} kkal, ${matched.fat}g lemak, ${matched.sugar}g gula, dan ${matched.sodium}mg natrium.\n\n${
          fits
            ? `Masih muat dalam target kalorimu hari ini (sisa setelah makan: ${Math.round(
                targets.calories - (totals.calories + matched.calories)
              )} kkal).`
            : `Jika dimakan penuh, kalorimu akan melewati target harian (+${Math.round(
                totals.calories + matched.calories - targets.calories
              )} kkal).`
        } Sebaiknya ambil 1/2 porsi & tambah sayur/air putih.`,
      };
    }
  }

  if (q.includes('olahraga') || q.includes('bakar') || q.includes('workout')) {
    return {
      mode: 'lokal',
      text: `Untuk mendukung target ${
        profile.goal === 'lose' ? 'penurunan berat badan' : 'tubuh sehat'
      }, idealnya lakukan:\n• Jalan cepat 30 menit (~155 kkal)\n• Latihan kekuatan 20 menit 3x/minggu (~145 kkal)\n• Peregangan 10 menit sebelum tidur\n\nJangan lupa aktifkan alarm olahraga di tab Jadwal agar konsisten!`,
    };
  }

  const summaryExcess =
    excesses.length > 0 ? excesses.map((e) => e.nutrient).join(', ') : 'Tidak ada yang berlebih';
  const summaryLack =
    deficiencies.length > 0
      ? deficiencies.map((d) => d.nutrient).join(', ')
      : 'Sudah cukup seimbang';
  return {
    mode: 'lokal',
    text: `Ringkasan Gizi Hari Ini (Skor ${score}/100):\n• Kalori: ${Math.round(totals.calories)} / ${targets.calories} kkal (${remaining >= 0 ? `sisa ${remaining}` : `lebih ${Math.abs(remaining)}`} kkal)\n• Berlebih: ${summaryExcess}\n• Kurang: ${summaryLack}\n\nCoba tanyakan spesifik seperti "Rekomendasi makan malam", "Apa yang berlebihan?", atau "Boleh minum kopi susu?".\n(Tip: masukkan API Key Gemini di Profil atau layar Scan untuk jawaban AI & deteksi foto asli!)`,
  };
}
