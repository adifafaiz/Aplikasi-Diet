import { FOOD_DATABASE } from '../data/foods';
import {
  ChatMessage,
  MealEntry,
  NutritionAnalysis,
  ScanResult,
  UserProfile,
} from '../types';

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const brace = text.match(/\{[\s\S]*\}/);
  return brace ? brace[0] : text;
}

export async function analyzeFoodPhotoWithGemini(
  dataUrl: string,
  apiKey: string
): Promise<ScanResult> {
  const base64Match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!base64Match) {
    throw new Error('Format foto tidak valid.');
  }
  const mimeType = base64Match[1];
  const base64Data = base64Match[2];

  const prompt = `Kamu adalah ahli gizi Indonesia. Analisis foto makanan ini dan kembalikan HANYA JSON valid dengan struktur:
{
  "name": "nama makanan Indonesia yang jelas",
  "servingLabel": "estimasi porsi (mis. 1 porsi ~250g)",
  "emoji": "1 emoji relevan",
  "confidence": 85,
  "calories": 420,
  "protein": 22,
  "carbs": 48,
  "fat": 14,
  "fiber": 4,
  "sugar": 6,
  "sodium": 650,
  "summary": "ringkasan 1 kalimat dalam Bahasa Indonesia",
  "excesses": ["poin zat yang cenderung berlebihan jika ada"],
  "deficiencies": ["poin zat yang kurang jika ada"],
  "recommendation": "saran praktis 1 kalimat agar lebih sehat"
}
Gunakan angka realistis untuk porsi yang terlihat di foto. Jangan tambahkan teks di luar JSON.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      apiKey.trim()
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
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
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      res.status === 400 || res.status === 403
        ? 'API Key Gemini tidak valid atau akses ditolak.'
        : `Gagal menghubungi Gemini AI (${res.status}). ${errText.slice(0, 80)}`
    );
  }

  const json = await res.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Respons AI kosong. Coba foto yang lebih jelas.');
  }

  const parsed = JSON.parse(extractJson(rawText)) as Partial<ScanResult>;
  return {
    name: parsed.name || 'Makanan Terdeteksi',
    servingLabel: parsed.servingLabel || '1 porsi estimasi',
    emoji: parsed.emoji || '🍽️',
    confidence: Math.min(99, Math.max(40, Number(parsed.confidence || 82))),
    calories: Math.max(0, Math.round(Number(parsed.calories || 250))),
    protein: Math.max(0, Number(Number(parsed.protein || 10).toFixed(1))),
    carbs: Math.max(0, Number(Number(parsed.carbs || 30).toFixed(1))),
    fat: Math.max(0, Number(Number(parsed.fat || 8).toFixed(1))),
    fiber: Math.max(0, Number(Number(parsed.fiber || 2).toFixed(1))),
    sugar: Math.max(0, Number(Number(parsed.sugar || 4).toFixed(1))),
    sodium: Math.max(0, Math.round(Number(parsed.sodium || 400))),
    summary: parsed.summary || 'Analisis gizi selesai berdasarkan tampilan foto.',
    excesses: Array.isArray(parsed.excesses) ? parsed.excesses.slice(0, 3) : [],
    deficiencies: Array.isArray(parsed.deficiencies) ? parsed.deficiencies.slice(0, 3) : [],
    recommendation:
      parsed.recommendation || 'Tambahkan sayuran hijau atau air putih untuk menyeimbangkan porsi.',
    mode: 'gemini',
  };
}

export function buildSimulatedScanResult(foodId: string): ScanResult {
  const item = FOOD_DATABASE.find((f) => f.id === foodId) || FOOD_DATABASE[2];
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
      ? `Nikmati secukupnya (bisa 3/4 porsi) dan imbangi dengan lauk tinggi protein atau sayur segar.`
      : deficiencies.length > 0
      ? `Menu cukup aman, tambahkan ${item.protein < 10 ? 'sumber protein' : 'sayur/buah berserat'} agar lebih seimbang.`
      : `Pilihan makanan sehat & seimbang! Cocok mendukung target dietmu.`;

  return {
    name: item.name,
    servingLabel: item.servingLabel,
    emoji: item.emoji,
    confidence: 91,
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    fiber: item.fiber,
    sugar: item.sugar,
    sodium: item.sodium,
    summary: `Terdeteksi ${item.name} (~${item.servingGrams}g) dengan ${item.calories} kkal.`,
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
          ? meals.map((m) => `- ${m.mealType}: ${m.name} (${m.calories} kkal, P ${m.protein}g, K ${m.carbs}g, L ${m.fat}g, Serat ${m.fiber}g, Gula ${m.sugar}g, Natrium ${m.sodium}mg)`).join('\n')
          : 'Belum ada makanan tercatat hari ini.';

      const systemContext = `Kamu adalah Ahli Gizi & Pelatih Diet Sehat berbahasa Indonesia bernama Asisten SehatHari.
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

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              { role: 'user', parts: [{ text: systemContext }] },
              { role: 'model', parts: [{ text: 'Siap! Saya akan membantu dengan data nutrisi hari ini.' }] },
              ...recent,
              { role: 'user', parts: [{ text: question }] },
            ],
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { text: text.trim(), mode: 'gemini' };
      }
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

  if (q.includes('menu') || q.includes('rekomendasi') || q.includes('makan malam') || q.includes('sarapan') || q.includes('saran')) {
    const budget = Math.max(200, Math.min(550, remaining > 150 ? remaining : 300));
    const picks = FOOD_DATABASE.filter(
      (f) => f.calories <= budget * 0.7 && (f.tags.includes('sehat') || f.tags.includes('serat') || f.tags.includes('tinggi protein'))
    ).slice(0, 3);
    return {
      mode: 'lokal',
      text: `Dengan sisa kuota sekitar ${remaining > 0 ? remaining : 0} kkal, ini rekomendasi menu sehat di kisaran ≤${budget} kkal:\n${picks
        .map((p) => `${p.emoji} ${p.name} — ${p.calories} kkal (Protein ${p.protein}g, Serat ${p.fiber}g)`)
        .join('\n')}\n\nTips: makan perlahan & hindari minuman manis tambahan.`,
    };
  }

  if (q.includes('nasi goreng') || q.includes('gorengan') || q.includes('mie') || q.includes('martabak') || q.includes('kopi')) {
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

  // Default holistic summary
  const summaryExcess = excesses.length > 0 ? excesses.map((e) => e.nutrient).join(', ') : 'Tidak ada yang berlebih';
  const summaryLack = deficiencies.length > 0 ? deficiencies.map((d) => d.nutrient).join(', ') : 'Sudah cukup seimbang';
  return {
    mode: 'lokal',
    text: `Ringkasan Gizi Hari Ini (Skor ${score}/100):\n• Kalori: ${Math.round(totals.calories)} / ${targets.calories} kkal (${remaining >= 0 ? `sisa ${remaining}` : `lebih ${Math.abs(remaining)}`} kkal)\n• Berlebih: ${summaryExcess}\n• Kurang: ${summaryLack}\n\nCoba tanyakan spesifik seperti "Rekomendasi makan malam", "Apa yang berlebihan?", atau "Boleh minum kopi susu?".\n(Tip: masukkan API Key Gemini di Profil untuk jawaban AI yang lebih bebas & vision foto asli!)`,
  };
}
