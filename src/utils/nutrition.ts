import {
  ActivityLevel,
  MealEntry,
  NutritionAnalysis,
  NutritionTargets,
  NutritionValues,
  UserProfile,
} from '../types';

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
