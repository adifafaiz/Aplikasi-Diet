import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Dumbbell,
  Flame,
  Leaf,
  Ruler,
  Scale,
  Sparkles,
  Target,
  User,
} from 'lucide-react';
import { ActivityLevel, DietGoal, Gender, PersonalizedPlan, UserProfile } from '../types';
import { buildPersonalizedPlan, calculateTargets } from '../utils/nutrition';

interface OnboardingViewProps {
  initialProfile: UserProfile;
  onComplete: (options: {
    profile: UserProfile;
    plan: PersonalizedPlan;
    applyScheduleAndAlarms: boolean;
    includeSampleMeals: boolean;
  }) => void;
}

const TOTAL_STEPS = 4;

export function OnboardingView({ initialProfile, onComplete }: OnboardingViewProps) {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<UserProfile>({
    ...initialProfile,
    name: initialProfile.name === 'Budi' ? '' : initialProfile.name,
  });
  const [applyScheduleAndAlarms, setApplyScheduleAndAlarms] = useState(true);
  const [includeSampleMeals, setIncludeSampleMeals] = useState(false);

  const liveTargets = useMemo(() => calculateTargets(profile), [profile]);
  const plan = useMemo(() => buildPersonalizedPlan(profile), [profile]);

  const canGoNext =
    step === 1
      ? profile.name.trim().length > 0 && profile.age >= 10 && profile.age <= 100
      : step === 2
      ? profile.heightCm >= 100 &&
        profile.heightCm <= 250 &&
        profile.weightKg >= 25 &&
        profile.weightKg <= 250 &&
        profile.targetWeightKg >= 25 &&
        profile.targetWeightKg <= 250
      : true;

  function suggestGoalForWeights(current: number, target: number): DietGoal {
    if (target < current - 0.5) return 'lose';
    if (target > current + 0.5) return 'gain';
    return 'maintain';
  }

  function handleNext() {
    if (!canGoNext) return;
    if (step === 2) {
      // Auto-select sensible default goal based on current vs target weight
      setProfile((prev) => ({
        ...prev,
        goal: suggestGoalForWeights(prev.weightKg, prev.targetWeightKg),
      }));
    }
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  }

  function handleFinish() {
    const cleanProfile: UserProfile = {
      ...profile,
      name: profile.name.trim() || 'Teman Sehat',
      waterTargetMl: plan.targets.waterMl,
    };
    onComplete({
      profile: cleanProfile,
      plan: buildPersonalizedPlan(cleanProfile),
      applyScheduleAndAlarms,
      includeSampleMeals,
    });
  }

  return (
    <div className="app-shell">
      <div className="flex-1 flex flex-col px-5 pt-5 pb-6 overflow-y-auto no-scrollbar safe-top safe-bottom">
        {/* Top brand + progress bar */}
        <header className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-2xl bg-[#1f8a5b] text-white flex items-center justify-center shadow-sm">
                <Leaf className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-[#15221b] leading-tight">SehatHari</p>
                <p className="text-[11px] text-[#5b6d62]">Setup Rencana Dietmu</p>
              </div>
            </div>
            <span className="rounded-full bg-[#e6f4ec] text-[#166a45] px-2.5 py-1 text-[11px] font-bold">
              Langkah {step}/{TOTAL_STEPS}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx <= step ? 'bg-[#1f8a5b]' : 'bg-[#dce5da]'
                }`}
              />
            ))}
          </div>
        </header>

        {/* Step Content */}
        <div className="flex-1 mt-6 animate-fade-in" key={step}>
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1f8a5b]">
                  <User className="w-3.5 h-3.5" /> Kenalan Dulu
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#15221b]">
                  Siapa namamu?
                </h1>
                <p className="text-sm text-[#5b6d62] leading-relaxed">
                  Data dasar ini dipakai untuk menghitung kebutuhan kalori harian, target gizi, dan jadwal sehatmu ke depan.
                </p>
              </div>

              <div className="rounded-3xl bg-white border border-[#e2e8e0] p-4 space-y-4 shadow-sm">
                <div>
                  <label className="text-xs font-bold text-[#3b5144]">Nama Panggilan</label>
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    placeholder="Contoh: Rina, Budi, Andi..."
                    autoFocus
                    className="mt-1.5 w-full rounded-2xl bg-[#f4f7f3] border border-[#e2e8e0] px-4 py-3 text-sm font-medium outline-none focus:border-[#1f8a5b]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#3b5144]">Jenis Kelamin</label>
                  <div className="grid grid-cols-2 gap-2.5 mt-1.5">
                    {(
                      [
                        { id: 'male', label: 'Laki-laki', emoji: '👨' },
                        { id: 'female', label: 'Perempuan', emoji: '👩' },
                      ] as Array<{ id: Gender; label: string; emoji: string }>
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setProfile({ ...profile, gender: g.id })}
                        className={`rounded-2xl border py-3 px-3 text-sm font-bold flex items-center justify-center gap-2 transition ${
                          profile.gender === g.id
                            ? 'bg-[#e6f4ec] border-[#1f8a5b] text-[#166a45]'
                            : 'bg-[#f4f7f3] border-transparent text-[#5b6d62]'
                        }`}
                      >
                        <span>{g.emoji}</span>
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#3b5144]">Umur (tahun)</label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={profile.age}
                    onChange={(e) =>
                      setProfile({ ...profile, age: Math.max(0, Number(e.target.value)) })
                    }
                    className="mt-1.5 w-full rounded-2xl bg-[#f4f7f3] border border-[#e2e8e0] px-4 py-3 text-base font-extrabold outline-none focus:border-[#1f8a5b]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1f8a5b]">
                  <Scale className="w-3.5 h-3.5" /> Ukuran Tubuh & Target
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#15221b]">
                  Berapa tinggi & berat badanmu?
                </h1>
                <p className="text-sm text-[#5b6d62] leading-relaxed">
                  Dari angka ini aplikasi akan menentukan BMI, kebutuhan kalori, dan estimasi waktu menuju berat targetmu.
                </p>
              </div>

              <div className="rounded-3xl bg-white border border-[#e2e8e0] p-4 space-y-3.5 shadow-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#3b5144] flex items-center gap-1">
                      <Ruler className="w-3.5 h-3.5 text-[#1f8a5b]" /> Tinggi (cm)
                    </label>
                    <input
                      type="number"
                      min={100}
                      max={250}
                      value={profile.heightCm}
                      onChange={(e) =>
                        setProfile({ ...profile, heightCm: Math.max(0, Number(e.target.value)) })
                      }
                      className="mt-1.5 w-full rounded-2xl bg-[#f4f7f3] border border-[#e2e8e0] px-3.5 py-3 text-lg font-extrabold outline-none focus:border-[#1f8a5b]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#3b5144] flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-[#1f8a5b]" /> Berat Saat Ini (kg)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={25}
                      max={250}
                      value={profile.weightKg}
                      onChange={(e) =>
                        setProfile({ ...profile, weightKg: Math.max(0, Number(e.target.value)) })
                      }
                      className="mt-1.5 w-full rounded-2xl bg-[#f4f7f3] border border-[#e2e8e0] px-3.5 py-3 text-lg font-extrabold outline-none focus:border-[#1f8a5b]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#3b5144] flex items-center gap-1">
                    <Target className="w-3.5 h-3.5 text-[#e87a3e]" /> Berat Badan Target (kg)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={25}
                    max={250}
                    value={profile.targetWeightKg}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        targetWeightKg: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="mt-1.5 w-full rounded-2xl bg-[#fdf0e7] border border-[#f2ceb6] px-4 py-3 text-lg font-extrabold text-[#9e471a] outline-none focus:border-[#e87a3e]"
                  />
                </div>
              </div>

              {/* Real-time BMI Preview */}
              {profile.heightCm >= 100 && profile.weightKg >= 25 && (
                <div className="rounded-3xl bg-gradient-to-br from-[#e8f6ee] to-[#f4f9f5] border border-[#cce3d4] p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#166a45]">
                      Status BMI Saat Ini
                    </p>
                    <p className="text-sm font-bold text-[#15221b] mt-0.5">
                      Kategori: <span className="text-[#1f8a5b]">{liveTargets.bmiLabel}</span>
                    </p>
                    <p className="text-xs text-[#5b6d62] mt-0.5">
                      Selisih ke target:{' '}
                      <strong>
                        {profile.targetWeightKg - profile.weightKg > 0 ? '+' : ''}
                        {(profile.targetWeightKg - profile.weightKg).toFixed(1)} kg
                      </strong>
                    </p>
                  </div>
                  <div className="w-16 h-16 rounded-2xl bg-white border border-[#cce3d4] flex flex-col items-center justify-center shrink-0">
                    <span className="text-xl font-extrabold text-[#1f8a5b] leading-none">
                      {liveTargets.bmi}
                    </span>
                    <span className="text-[10px] text-[#5b6d62] mt-0.5">BMI</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1f8a5b]">
                  <Flame className="w-3.5 h-3.5" /> Tujuan & Gaya Hidup
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#15221b]">
                  Apa fokus utamamu?
                </h1>
                <p className="text-sm text-[#5b6d62] leading-relaxed">
                  Kami akan menyesuaikan target kalori, porsi protein, dan jadwal olahraga yang paling realistis untukmu.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#3b5144]">Tujuan Diet</p>
                {(
                  [
                    {
                      id: 'lose',
                      emoji: '🔥',
                      title: 'Turunkan Berat Badan',
                      desc: 'Defisit kalori sehat sekitar 450 kkal/hari',
                    },
                    {
                      id: 'maintain',
                      emoji: '⚖️',
                      title: 'Jaga Berat & Pola Sehat',
                      desc: 'Kalori seimbang agar tubuh tetap bugar',
                    },
                    {
                      id: 'gain',
                      emoji: '💪',
                      title: 'Naik Berat / Massa Otot',
                      desc: 'Surplus kalori terkendali + protein tinggi',
                    },
                  ] as Array<{ id: DietGoal; emoji: string; title: string; desc: string }>
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setProfile({ ...profile, goal: g.id })}
                    className={`w-full rounded-2xl border p-3.5 flex items-center gap-3 text-left transition ${
                      profile.goal === g.id
                        ? 'bg-[#e6f4ec] border-[#1f8a5b]'
                        : 'bg-white border-[#e2e8e0]'
                    }`}
                  >
                    <span className="text-2xl">{g.emoji}</span>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-[#15221b]">{g.title}</p>
                      <p className="text-xs text-[#5b6d62]">{g.desc}</p>
                    </div>
                    {profile.goal === g.id && (
                      <span className="w-6 h-6 rounded-full bg-[#1f8a5b] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#3b5144]">Aktivitas Harian</p>
                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      { id: 'sedentary', title: 'Jarang Olahraga', desc: 'Banyak duduk / kerja di depan layar' },
                      { id: 'light', title: 'Aktivitas Ringan', desc: 'Olahraga santai 1–3× seminggu' },
                      { id: 'moderate', title: 'Aktivitas Sedang', desc: 'Olahraga rutin 3–5× seminggu' },
                      { id: 'active', title: 'Sangat Aktif', desc: 'Olahraga hampir setiap hari / kerja fisik' },
                    ] as Array<{ id: ActivityLevel; title: string; desc: string }>
                  ).map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setProfile({ ...profile, activityLevel: act.id })}
                      className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between text-left transition ${
                        profile.activityLevel === act.id
                          ? 'bg-[#e6f4ec] border-[#1f8a5b]'
                          : 'bg-white border-[#e2e8e0]'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-[#15221b]">{act.title}</p>
                        <p className="text-[11px] text-[#5b6d62]">{act.desc}</p>
                      </div>
                      {profile.activityLevel === act.id && (
                        <Check className="w-4 h-4 text-[#1f8a5b] shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1f8a5b]">
                  <Sparkles className="w-3.5 h-3.5" /> Rencana Personal Siap!
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#15221b]">
                  Panduanmu ke Depan, {profile.name || 'Teman'}
                </h1>
                <p className="text-xs text-[#5b6d62] leading-relaxed">{plan.summary}</p>
              </div>

              {/* Targets Hero */}
              <div className="rounded-3xl bg-gradient-to-br from-[#1f8a5b] to-[#166a45] text-white p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-white/75">Target Kalori Harian</p>
                    <p className="text-3xl font-extrabold leading-tight">
                      {plan.targets.calories} <span className="text-sm font-medium">kkal</span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/15 px-3 py-2 text-right">
                    <p className="text-[10px] text-white/75">BMI {plan.targets.bmi}</p>
                    <p className="text-xs font-bold">{plan.targets.bmiLabel}</p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/15 text-center text-[11px]">
                  <div>
                    <p className="text-white/70">Protein</p>
                    <p className="font-bold">{plan.targets.protein}g</p>
                  </div>
                  <div>
                    <p className="text-white/70">Karbo</p>
                    <p className="font-bold">{plan.targets.carbs}g</p>
                  </div>
                  <div>
                    <p className="text-white/70">Lemak</p>
                    <p className="font-bold">{plan.targets.fat}g</p>
                  </div>
                  <div>
                    <p className="text-white/70">Air</p>
                    <p className="font-bold">{plan.targets.waterMl}ml</p>
                  </div>
                </div>

                {plan.estimatedWeeks && (
                  <p className="rounded-xl bg-white/15 px-3 py-2 text-[11px] font-semibold">
                    🎯 Target {profile.weightKg} kg → {profile.targetWeightKg} kg · Estimasi{' '}
                    <strong>±{plan.estimatedWeeks} minggu</strong> ({plan.weeklyPaceKg} kg/minggu)
                  </p>
                )}
              </div>

              {/* Action Guidance */}
              <div className="rounded-3xl bg-white border border-[#e2e8e0] p-4 space-y-3 shadow-sm">
                <p className="text-xs font-extrabold text-[#15221b] uppercase tracking-wide">
                  Yang Perlu Kamu Lakukan di Aplikasi Ini
                </p>
                <div className="space-y-2.5">
                  {plan.guidance.map((g) => (
                    <div key={g.title} className="flex items-start gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-[#f4f7f3] flex items-center justify-center text-base shrink-0">
                        {g.emoji}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#15221b]">{g.title}</p>
                        <p className="text-[11px] text-[#5b6d62] leading-snug">{g.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Setup toggles */}
              <div className="rounded-3xl bg-white border border-[#e2e8e0] p-4 space-y-3 shadow-sm">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyScheduleAndAlarms}
                    onChange={(e) => setApplyScheduleAndAlarms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#1f8a5b]"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-[#15221b] flex items-center gap-1.5">
                      <Dumbbell className="w-3.5 h-3.5 text-[#1f8a5b]" />
                      <Bell className="w-3.5 h-3.5 text-[#1f8a5b]" />
                      Pasang jadwal olahraga & alarm otomatis
                    </p>
                    <p className="text-[11px] text-[#5b6d62]">
                      {plan.suggestedWorkouts.length} jadwal olahraga + {plan.suggestedAlarms.length}{' '}
                      alarm harian sesuai tujuanmu
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer pt-2 border-t border-[#eef2ed]">
                  <input
                    type="checkbox"
                    checked={includeSampleMeals}
                    onChange={(e) => setIncludeSampleMeals(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#1f8a5b]"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-[#15221b]">Sertakan contoh catatan makanan hari ini</p>
                    <p className="text-[11px] text-[#5b6d62]">
                      Kosongkan jika ingin mulai mencatat makanan sendiri dari nol
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Buttons */}
        <footer className="mt-6 flex items-center gap-2.5">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="h-12 px-4 rounded-2xl bg-white border border-[#e2e8e0] text-[#15221b] text-sm font-bold flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali
            </button>
          )}
          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext}
              className="flex-1 h-12 rounded-2xl bg-[#1f8a5b] disabled:opacity-40 text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition"
            >
              Lanjut <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="flex-1 h-12 rounded-2xl bg-[#1f8a5b] text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-[0.99] transition"
            >
              <Sparkles className="w-4 h-4" /> Mulai Perjalanan Sehatku
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
