import {
  ActivityLevel,
  AlarmItem,
  MealEntry,
  NutritionAnalysis,
  NutritionTargets,
  NutritionValues,
  PersonalizedPlan,
  UserProfile,
  WorkoutItem,
} from '../types';
import { getTodayKey, shiftDate } from './date';

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export function calculateTargets(profile: UserProfile): NutritionTargets {
  const { gender, age, heightCm, weightKg, activityLevel, goal, waterTargetMl } = profile;
  const bmrRaw =
    gender === 'male'
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  const bmr = Math.round(bmrRaw);
  const tdee = Math.round(bmrRaw * ACTIVITY_FACTOR[activityLevel]);

  let calories = tdee;
  if (goal === 'lose') calories = Math.max(1200, tdee - 450);
  if (goal === 'gain') calories = tdee + 300;
  calories = Math.round(calories / 10) * 10;

  // Macro split adjusted by goal
  const proteinRatio = goal === 'lose' ? 0.3 : goal === 'gain' ? 0.28 : 0.25;
  const fatRatio = 0.27;
  const carbRatio = 1 - proteinRatio - fatRatio;

  const protein = Math.round((calories * proteinRatio) / 4);
  const fat = Math.round((calories * fatRatio) / 9);
  const carbs = Math.round((calories * carbRatio) / 4);

  const heightM = Math.max(0.5, heightCm / 100);
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  let bmiLabel = 'Normal';
  if (bmi < 18.5) bmiLabel = 'Kurus';
  else if (bmi < 25) bmiLabel = 'Ideal';
  else if (bmi < 30) bmiLabel = 'Berlebih';
  else bmiLabel = 'Obesitas';

  return {
    bmr,
    tdee,
    bmi,
    bmiLabel,
    calories,
    protein,
    carbs,
    fat,
    fiber: 28,
    sugar: 35,
    sodium: 2000,
    waterMl: waterTargetMl || Math.round(weightKg * 32),
  };
}

export function sumNutrition(meals: MealEntry[]): NutritionValues {
  return meals.reduce<NutritionValues>(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      protein: Number((acc.protein + m.protein).toFixed(1)),
      carbs: Number((acc.carbs + m.carbs).toFixed(1)),
      fat: Number((acc.fat + m.fat).toFixed(1)),
      fiber: Number((acc.fiber + m.fiber).toFixed(1)),
      sugar: Number((acc.sugar + m.sugar).toFixed(1)),
      sodium: Math.round(acc.sodium + m.sodium),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 }
  );
}

export function analyzeDailyNutrition(
  meals: MealEntry[],
  profile: UserProfile,
  waterMl: number,
  burnedCalories: number
): NutritionAnalysis {
  const targets = calculateTargets(profile);
  const totals = sumNutrition(meals);

  const excesses: NutritionAnalysis['excesses'] = [];
  const deficiencies: NutritionAnalysis['deficiencies'] = [];
  const positives: string[] = [];
  const suggestions: NutritionAnalysis['suggestions'] = [];

  let score = 88;
  const effectiveCalTarget = targets.calories + Math.round(burnedCalories * 0.5);

  if (meals.length === 0) {
    return {
      score: 60,
      headline: 'Belum ada makanan tercatat hari ini. Yuk mulai dari sarapan atau scan kamera!',
      excesses: [],
      deficiencies: [
        { nutrient: 'Asupan Energi', detail: 'Tubuh butuh bahan bakar sehat di pagi hari.' },
        { nutrient: 'Air Putih', detail: waterMl < 500 ? 'Minum 1-2 gelas air setelah bangun tidur.' : 'Bagus, teruskan hidrasi!' },
      ],
      positives: burnedCalories > 0 ? [`Sudah membakar ${burnedCalories} kkal dari olahraga.`] : [],
      suggestions: [
        { name: 'Oatmeal + Telur Rebus', reason: 'Kombinasi serat & protein stabil untuk pagi', calories: 313, emoji: '🥣' },
        { name: 'Roti Gandum + Pisang', reason: 'Praktis, cepat, rendah gula tambahan', calories: 280, emoji: '🍞' },
      ],
      totals,
      targets,
    };
  }

  // Calories
  if (totals.calories > effectiveCalTarget * 1.12) {
    const over = Math.round(totals.calories - effectiveCalTarget);
    excesses.push({
      nutrient: 'Kalori Berlebih',
      detail: `Melebihi target harian sekitar +${over} kkal. Kurangi porsi karbohidrat/gorengan di jam makan berikutnya.`,
      severity: 'high',
    });
    score -= 18;
  } else if (totals.calories > effectiveCalTarget) {
    const over = Math.round(totals.calories - effectiveCalTarget);
    excesses.push({
      nutrient: 'Kalori Sedikit Lewat',
      detail: `Lebih +${over} kkal dari target. Tambah jalan santai 20 menit untuk menyeimbangkan.`,
      severity: 'warning',
    });
    score -= 8;
  } else if (totals.calories >= effectiveCalTarget * 0.65) {
    positives.push(`Kalori harian terkendali (${Math.round(totals.calories)} dari ${effectiveCalTarget} kkal).`);
  }

  // Sugar
  if (totals.sugar > targets.sugar) {
    const over = Math.round(totals.sugar - targets.sugar);
    excesses.push({
      nutrient: 'Gula Tinggi',
      detail: `Asupan gula ${Math.round(totals.sugar)}g (lebih +${over}g dari batas ideal ${targets.sugar}g). Batasi minuman manis & camilan.`,
      severity: 'high',
    });
    score -= 14;
  } else if (totals.sugar > targets.sugar * 0.72) {
    excesses.push({
      nutrient: 'Gula Mendekati Batas',
      detail: `Sudah ${Math.round(totals.sugar)}g dari batas ${targets.sugar}g. Hindari gula tambahan malam ini.`,
      severity: 'warning',
    });
    score -= 6;
  } else {
    positives.push('Gula harian masih aman di bawah batas anjuran.');
  }

  // Sodium
  if (totals.sodium > targets.sodium) {
    excesses.push({
      nutrient: 'Natrium (Garam) Tinggi',
      detail: `Sudah ${totals.sodium}mg (batas ${targets.sodium}mg). Kurangi makanan instan, kuah asin, & kecap berlebih.`,
      severity: 'high',
    });
    score -= 12;
  } else if (totals.sodium > targets.sodium * 0.72) {
    excesses.push({
      nutrient: 'Natrium Cukup Tinggi',
      detail: `${totals.sodium}mg (${Math.round((totals.sodium / targets.sodium) * 100)}% batas harian). Pilih lauk rebus/bakar tanpa banyak garam.`,
      severity: 'warning',
    });
    score -= 5;
  }

  // Fat
  if (totals.fat > targets.fat * 1.15) {
    excesses.push({
      nutrient: 'Lemak Berlebih',
      detail: `${Math.round(totals.fat)}g vs target ${targets.fat}g. Kemungkinan dari gorengan/santan.`,
      severity: 'high',
    });
    score -= 10;
  }

  // Carbs
  if (totals.carbs > targets.carbs * 1.15) {
    excesses.push({
      nutrient: 'Karbohidrat Berlebih',
      detail: `${Math.round(totals.carbs)}g vs target ${targets.carbs}g. Kurangi porsi nasi/mie atau ganti ke sayur.`,
      severity: 'warning',
    });
    score -= 7;
  }

  // Deficiencies
  if (totals.protein < targets.protein * 0.65) {
    const lack = Math.round(targets.protein - totals.protein);
    deficiencies.push({
      nutrient: 'Kurang Protein',
      detail: `Baru ${Math.round(totals.protein)}g dari ${targets.protein}g (kurang ~${lack}g). Protein penting menjaga otot & rasa kenyang.`,
    });
    suggestions.push({
      name: 'Dada Ayam Bakar / Ikan Bakar',
      reason: 'Tambah +24–32g protein rendah lemak',
      calories: 198,
      emoji: '🍗',
    });
    score -= 10;
  } else {
    positives.push(`Asupan protein sudah baik (${Math.round(totals.protein)}g).`);
  }

  if (totals.fiber < targets.fiber * 0.55) {
    const lack = Math.round(targets.fiber - totals.fiber);
    deficiencies.push({
      nutrient: 'Kurang Serat & Sayur',
      detail: `Baru ${totals.fiber.toFixed(1)}g dari ${targets.fiber}g (kurang ~${lack}g). Tambah sayuran hijau atau buah.`,
    });
    suggestions.push({
      name: 'Capcay Kuah / Sayur Asem',
      reason: 'Tambah +4–5g serat dengan kalori rendah',
      calories: 110,
      emoji: '🥦',
    });
    score -= 9;
  } else {
    positives.push('Asupan serat harian sudah sangat baik.');
  }

  if (waterMl < targets.waterMl * 0.6) {
    const lack = targets.waterMl - waterMl;
    deficiencies.push({
      nutrient: 'Kurang Air Putih',
      detail: `Baru ${waterMl}ml dari target ${targets.waterMl}ml (kurang ${lack}ml). Dehidrasi sering memicu rasa lapar palsu.`,
    });
    score -= 6;
  } else {
    positives.push(`Hidrasi terjaga baik (${waterMl}ml air putih).`);
  }

  if (burnedCalories > 0) {
    positives.push(`Bagus! Olahraga hari ini membakar ${burnedCalories} kkal.`);
    score += 4;
  }

  if (suggestions.length === 0) {
    suggestions.push(
      { name: 'Salad Ayam Panggang', reason: 'Seimbang protein & serat untuk makan malam', calories: 245, emoji: '🥙' },
      { name: 'Apel Merah / Pepaya', reason: 'Camilan segar rendah kalori & kaya vitamin', calories: 75, emoji: '🍎' }
    );
  } else if (suggestions.length < 3) {
    suggestions.push({
      name: 'Tempe Bacem / Tahu Rebus',
      reason: 'Protein nabati & serat sehat ekonomis',
      calories: 118,
      emoji: '🫘',
    });
  }

  score = Math.max(25, Math.min(98, Math.round(score)));

  let headline = 'Pola makanmu hari ini cukup seimbang, pertahankan!';
  if (excesses.some((e) => e.severity === 'high') && deficiencies.length > 0) {
    headline = `Perlu penyesuaian: ${excesses[0].nutrient} namun masih ${deficiencies[0].nutrient.toLowerCase()}.`;
  } else if (excesses.length > 0) {
    headline = `Perhatikan ${excesses[0].nutrient.toLowerCase()} hari ini ya.`;
  } else if (deficiencies.length > 0) {
    headline = `Secara kalori aman, tapi masih ${deficiencies[0].nutrient.toLowerCase()}.`;
  }

  return {
    score,
    headline,
    excesses,
    deficiencies,
    positives,
    suggestions,
    totals,
    targets,
  };
}

export function buildPersonalizedPlan(profile: UserProfile): PersonalizedPlan {
  const recommendedWater = Math.max(1500, Math.min(3500, Math.round((profile.weightKg * 32) / 100) * 100));
  const targets = calculateTargets({ ...profile, waterTargetMl: recommendedWater });
  const weightDiffKg = Number((profile.targetWeightKg - profile.weightKg).toFixed(1));
  const today = getTodayKey();
  const tomorrow = shiftDate(today, 1);

  let goalLabel = 'Menjaga Berat Badan';
  let weeklyPaceKg = 0;
  if (profile.goal === 'lose') {
    goalLabel = 'Menurunkan Berat Badan';
    weeklyPaceKg = 0.4;
  } else if (profile.goal === 'gain') {
    goalLabel = 'Menambah Berat & Massa Otot';
    weeklyPaceKg = 0.3;
  }

  const estimatedWeeks =
    weeklyPaceKg > 0 && Math.abs(weightDiffKg) >= 0.5
      ? Math.max(1, Math.round(Math.abs(weightDiffKg) / weeklyPaceKg))
      : null;

  const summary =
    profile.goal === 'lose'
      ? `Fokus defisit kalori sehat (~${targets.tdee - targets.calories} kkal/hari) agar turun sekitar 0,4 kg per minggu tanpa kehilangan otot.`
      : profile.goal === 'gain'
      ? `Fokus surplus kalori terkendali (+${targets.calories - targets.tdee} kkal/hari) dengan protein tinggi untuk membangun massa otot.`
      : `Fokus menjaga energi harian di kisaran ${targets.calories} kkal agar berat badan tetap ideal dan tubuh bugar.`;

  const guidance: PersonalizedPlan['guidance'] = [
    {
      emoji: '🍽️',
      title: `Pola Makan ${targets.calories} kkal / hari`,
      detail: `Bagi menjadi Sarapan ~25%, Makan Siang ~35%, Makan Malam ~25%, dan Camilan sehat ~15%. Prioritaskan protein ${targets.protein}g & serat ${targets.fiber}g.`,
    },
    {
      emoji: '💧',
      title: `Target Air Putih ${targets.waterMl} ml`,
      detail: `Setara sekitar ${Math.round(targets.waterMl / 250)} gelas per hari. Gunakan tombol +250ml di Beranda agar hidrasi selalu terpantau.`,
    },
    {
      emoji: '📸',
      title: 'Scan & Evaluasi AI Setiap Hari',
      detail: 'Foto makananmu lewat tombol Scan kamera, lalu cek tab Tanya AI untuk tahu nutrisi apa yang berlebih atau kurang.',
    },
    {
      emoji: '🩺',
      title: 'Pantau Berat & Kesehatan Mingguan',
      detail:
        targets.bmi >= 25
          ? `BMI kamu saat ini ${targets.bmi} (${targets.bmiLabel}). Timbang berat 1x/minggu di pagi hari dan rutin cek tensi.`
          : targets.bmi < 18.5
          ? `BMI kamu saat ini ${targets.bmi} (${targets.bmiLabel}). Pastikan asupan kalori & protein tidak terlewat setiap hari.`
          : `BMI kamu sudah ideal (${targets.bmi}). Pertahankan ritme tidur 7–8 jam dan cek kesehatan berkala.`,
    },
  ];

  const isLightOrSedentary =
    profile.activityLevel === 'sedentary' || profile.activityLevel === 'light';

  const suggestedWorkouts: WorkoutItem[] =
    profile.goal === 'lose'
      ? [
          {
            id: 'plan-w1',
            date: today,
            title: isLightOrSedentary ? 'Jalan Kaki Cepat' : 'Jogging Ringan',
            type: isLightOrSedentary ? 'jalan' : 'kardio',
            time: '06:30',
            durationMin: isLightOrSedentary ? 30 : 25,
            caloriesBurned: isLightOrSedentary ? 160 : 225,
            completed: false,
            notes: 'Rekomendasi awal sesuai target defisit kalorimu',
          },
          {
            id: 'plan-w2',
            date: tomorrow,
            title: 'Latihan Kekuatan Rumah',
            type: 'kekuatan',
            time: '17:30',
            durationMin: 20,
            caloriesBurned: 145,
            completed: false,
            notes: 'Push-up, squat, plank 3 set agar otot tetap kencang',
          },
        ]
      : profile.goal === 'gain'
      ? [
          {
            id: 'plan-w1',
            date: today,
            title: 'Latihan Kekuatan & Otot',
            type: 'kekuatan',
            time: '17:00',
            durationMin: 30,
            caloriesBurned: 200,
            completed: false,
            notes: 'Fokus gerakan dasar: push-up, squat, lunge, plank',
          },
          {
            id: 'plan-w2',
            date: tomorrow,
            title: 'Jalan Santai & Mobilitas',
            type: 'fleksibilitas',
            time: '07:00',
            durationMin: 20,
            caloriesBurned: 85,
            completed: false,
            notes: 'Membantu pemulihan otot & nafsu makan sehat',
          },
        ]
      : [
          {
            id: 'plan-w1',
            date: today,
            title: 'Jalan Kaki & Peregangan',
            type: 'jalan',
            time: '06:45',
            durationMin: 25,
            caloriesBurned: 130,
            completed: false,
            notes: 'Menjaga kebugaran & kesehatan jantung harian',
          },
          {
            id: 'plan-w2',
            date: tomorrow,
            title: 'Yoga & Fleksibilitas',
            type: 'fleksibilitas',
            time: '17:30',
            durationMin: 25,
            caloriesBurned: 95,
            completed: false,
            notes: 'Mengurangi pegal & meningkatkan kualitas tidur',
          },
        ];

  const suggestedAlarms: AlarmItem[] = [
    {
      id: 'plan-a1',
      time: profile.goal === 'gain' ? '16:50' : '06:20',
      label:
        profile.goal === 'gain'
          ? 'Pemanasan & Latihan Otot'
          : 'Olahraga Pagi & Pemanasan',
      category: 'olahraga',
      days: [1, 2, 3, 4, 5, 6],
      enabled: true,
      soundEnabled: true,
    },
    {
      id: 'plan-a2',
      time: '10:00',
      label: `Minum Air Putih (target ${targets.waterMl}ml/hari)`,
      category: 'air',
      days: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      soundEnabled: true,
    },
    {
      id: 'plan-a3',
      time: '18:30',
      label:
        profile.goal === 'lose'
          ? 'Makan Malam Ringan & Cukup Serat'
          : 'Makan Malam Bergizi & Protein',
      category: 'makan',
      days: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      soundEnabled: true,
    },
    {
      id: 'plan-a4',
      time: '21:30',
      label: 'Cek Kesehatan Ringan & Persiapan Tidur',
      category: 'kesehatan',
      days: [1, 3, 5],
      enabled: true,
      soundEnabled: true,
    },
  ];

  const durationText = estimatedWeeks
    ? `Estimasi menuju ${profile.targetWeightKg} kg: sekitar ${estimatedWeeks} minggu.`
    : `Fokus utama kita adalah menjaga kesehatan & berat badan stabil di kisaran ${profile.weightKg} kg.`;

  const welcomeMessage = `Halo ${profile.name}! Profil & rencanamu sudah siap.\n• BMI saat ini: ${targets.bmi} (${targets.bmiLabel})\n• Tujuan: ${goalLabel}\n• Target harian: ${targets.calories} kkal | Protein ${targets.protein}g | Karbo ${targets.carbs}g | Lemak ${targets.fat}g | Air ${targets.waterMl}ml\n• ${durationText}\n\nMulai catat makanan atau gunakan Scan Kamera, nanti saya bantu cek apakah ada yang berlebihan atau kurang!`;

  return {
    targets,
    goalLabel,
    weeklyPaceKg,
    estimatedWeeks,
    weightDiffKg,
    summary,
    guidance,
    suggestedWorkouts,
    suggestedAlarms,
    welcomeMessage,
  };
}
