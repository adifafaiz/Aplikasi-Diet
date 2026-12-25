import {
  Bell,
  Camera,
  ChevronRight,
  Droplets,
  Flame,
  Minus,
  Plus,
  Sparkles,
  CheckCircle2,
  Clock,
  Dumbbell,
} from 'lucide-react';
import { AlarmItem, NutritionAnalysis, TabId, UserProfile, WorkoutItem } from '../types';
import { formatDateID } from '../utils/date';

interface HomeViewProps {
  todayKey: string;
  profile: UserProfile;
  analysis: NutritionAnalysis;
  waterMl: number;
  burnedCalories: number;
  todayWorkouts: WorkoutItem[];
  alarms: AlarmItem[];
  onAddWater: (deltaMl: number) => void;
  onNavigate: (tab: TabId) => void;
  onOpenScan: () => void;
  onOpenProfile: () => void;
  onToggleWorkout: (id: string) => void;
}

export function HomeView({
  todayKey,
  profile,
  analysis,
  waterMl,
  burnedCalories,
  todayWorkouts,
  alarms,
  onAddWater,
  onNavigate,
  onOpenScan,
  onOpenProfile,
  onToggleWorkout,
}: HomeViewProps) {
  const { totals, targets, score, excesses, deficiencies, headline } = analysis;
  const effectiveTarget = targets.calories + Math.round(burnedCalories * 0.5);
  const remaining = Math.round(effectiveTarget - totals.calories);
  const progress = Math.min(1, totals.calories / Math.max(1, effectiveTarget));

  const ringSize = 152;
  const strokeWidth = 13;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const nextWorkout = todayWorkouts.find((w) => !w.completed) || todayWorkouts[0];
  const activeAlarms = alarms
    .filter((a) => a.enabled)
    .sort((a, b) => a.time.localeCompare(b.time));
  const nextAlarm = activeAlarms[0];

  const macros = [
    {
      label: 'Protein',
      value: totals.protein,
      target: targets.protein,
      unit: 'g',
      color: 'bg-[#1F8A5B]',
      track: 'bg-[#E6F4EC]',
    },
    {
      label: 'Karbo',
      value: totals.carbs,
      target: targets.carbs,
      unit: 'g',
      color: 'bg-[#E87A3E]',
      track: 'bg-[#FDF0E7]',
    },
    {
      label: 'Lemak',
      value: totals.fat,
      target: targets.fat,
      unit: 'g',
      color: 'bg-[#D6A12A]',
      track: 'bg-[#FBF4E1]',
    },
    {
      label: 'Serat',
      value: totals.fiber,
      target: targets.fiber,
      unit: 'g',
      color: 'bg-[#2584C4]',
      track: 'bg-[#E6F2FA]',
    },
  ];

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      {/* Header */}
      <header className="flex items-center justify-between pt-2">
        <div>
          <p className="text-xs font-medium text-[#5b6d62] capitalize">{formatDateID(todayKey)}</p>
          <h1 className="text-xl font-extrabold tracking-tight text-[#15221b]">
            Halo, {profile.name} 👋
          </h1>
        </div>
        <button
          onClick={onOpenProfile}
          aria-label="Buka profil"
          className="flex items-center gap-2 rounded-full bg-white border border-[#e2e8e0] pl-3 pr-1.5 py-1.5 shadow-sm active:scale-95 transition"
        >
          <span className="text-xs font-semibold text-[#1f8a5b]">BMI {targets.bmi}</span>
          <span className="w-8 h-8 rounded-full bg-[#1f8a5b] text-white font-bold text-sm flex items-center justify-center">
            {profile.name.charAt(0).toUpperCase() || 'S'}
          </span>
        </button>
      </header>

      {/* Main Calorie Ring Card */}
      <section className="rounded-3xl bg-white border border-[#e2e8e0] p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f4ec] px-2.5 py-1 text-[11px] font-semibold text-[#166a45]">
              <Flame className="w-3.5 h-3.5" />
              {profile.goal === 'lose'
                ? 'Mode Defisit Kalori'
                : profile.goal === 'gain'
                ? 'Mode Naik Massa Otot'
                : 'Mode Jaga Berat'}
            </span>
          </div>
          <span className="text-xs font-semibold text-[#5b6d62]">
            {profile.weightKg}kg → <strong className="text-[#15221b]">{profile.targetWeightKg}kg</strong>
            <span className="mx-1.5 text-[#cbd5cb]">·</span>
            Skor{' '}
            <strong className={score >= 75 ? 'text-[#1f8a5b]' : 'text-[#e87a3e]'}>{score}</strong>
          </span>
        </div>

        <div className="flex items-center gap-5">
          {/* Ring */}
          <div className="relative shrink-0" style={{ width: ringSize, height: ringSize }}>
            <svg width={ringSize} height={ringSize} className="-rotate-90">
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="#edf2ec"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={remaining < 0 ? '#d14343' : '#1f8a5b'}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-[#5b6d62]">
                {remaining >= 0 ? 'Sisa Kalori' : 'Melebihi'}
              </span>
              <span
                className={`text-2xl font-extrabold leading-tight tracking-tight ${
                  remaining < 0 ? 'text-[#d14343]' : 'text-[#15221b]'
                }`}
              >
                {Math.abs(remaining)}
              </span>
              <span className="text-[11px] text-[#5b6d62]">kkal</span>
            </div>
          </div>

          {/* Right stats */}
          <div className="flex-1 space-y-2.5 text-sm">
            <div className="rounded-2xl bg-[#f4f7f3] px-3 py-2">
              <p className="text-[11px] text-[#5b6d62]">Masuk</p>
              <p className="font-bold text-[#15221b]">{Math.round(totals.calories)} kkal</p>
            </div>
            <div className="rounded-2xl bg-[#fdf0e7] px-3 py-2">
              <p className="text-[11px] text-[#a05226]">Terbakar (Olahraga)</p>
              <p className="font-bold text-[#c75e25]">{burnedCalories} kkal</p>
            </div>
            <div className="flex items-center justify-between px-1 text-xs text-[#5b6d62]">
              <span>Target</span>
              <strong className="text-[#15221b]">{effectiveTarget} kkal</strong>
            </div>
          </div>
        </div>

        {/* Macros */}
        <div className="grid grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-[#eef2ed]">
          {macros.map((m) => {
            const pct = Math.min(100, Math.round((m.value / Math.max(1, m.target)) * 100));
            return (
              <div key={m.label} className="space-y-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-medium text-[#5b6d62]">{m.label}</span>
                </div>
                <div className={`h-2 rounded-full ${m.track} overflow-hidden`}>
                  <div
                    className={`h-full rounded-full ${m.color} transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] font-semibold text-[#15221b]">
                  {Math.round(m.value)}
                  <span className="text-[#7c8c82] font-normal">/{m.target}{m.unit}</span>
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={onOpenScan}
          className="flex items-center gap-3 rounded-2xl bg-[#1f8a5b] text-white p-3.5 shadow-sm active:scale-[0.98] transition text-left"
        >
          <span className="w-10 h-10 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">Scan Makanan</p>
            <p className="text-[11px] text-white/80">Hitung kalori kamera</p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('ai')}
          className="flex items-center gap-3 rounded-2xl bg-white border border-[#e2e8e0] text-[#15221b] p-3.5 shadow-sm active:scale-[0.98] transition text-left"
        >
          <span className="w-10 h-10 rounded-xl bg-[#e6f4ec] text-[#1f8a5b] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">Cek Gizi AI</p>
            <p className="text-[11px] text-[#5b6d62]">Berlebih / kurang apa?</p>
          </div>
        </button>
      </div>

      {/* AI Daily Insight Card */}
      <section
        onClick={() => onNavigate('ai')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onNavigate('ai')}
        className="rounded-3xl bg-gradient-to-br from-[#e8f6ee] to-[#f4f9f5] border border-[#cde5d6] p-4 cursor-pointer active:scale-[0.99] transition"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-[#166a45]">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wide">Analisis AI Hari Ini</span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#166a45]" />
        </div>
        <p className="text-sm font-semibold text-[#15221b] mt-2 leading-snug">{headline}</p>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {excesses.slice(0, 2).map((ex) => (
            <span
              key={ex.nutrient}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                ex.severity === 'high'
                  ? 'bg-[#fbeaea] text-[#b42c2c]'
                  : 'bg-[#fdf0e7] text-[#b5551e]'
              }`}
            >
              ↑ {ex.nutrient}
            </span>
          ))}
          {deficiencies.slice(0, 2).map((df) => (
            <span
              key={df.nutrient}
              className="rounded-full bg-[#e6f2fa] text-[#1d6699] px-2.5 py-0.5 text-[11px] font-semibold"
            >
              ↓ {df.nutrient}
            </span>
          ))}
          {excesses.length === 0 && deficiencies.length === 0 && (
            <span className="rounded-full bg-white text-[#1f8a5b] px-2.5 py-0.5 text-[11px] font-semibold">
              ✓ Gizi harian seimbang
            </span>
          )}
        </div>
      </section>

      {/* Water Tracker */}
      <section className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#e6f2fa] text-[#2584c4] flex items-center justify-center">
              <Droplets className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#15221b]">Air Putih</p>
              <p className="text-xs text-[#5b6d62]">
                {waterMl} / {targets.waterMl} ml ({Math.round((waterMl / Math.max(1, targets.waterMl)) * 100)}%)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onAddWater(-250)}
              aria-label="Kurangi air"
              className="w-9 h-9 rounded-xl bg-[#f4f7f3] text-[#15221b] flex items-center justify-center active:scale-90 transition"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={() => onAddWater(250)}
              className="h-9 px-3 rounded-xl bg-[#2584c4] text-white text-xs font-bold flex items-center gap-1 active:scale-95 transition"
            >
              <Plus className="w-3.5 h-3.5" /> 250ml
            </button>
          </div>
        </div>
        <div className="mt-3 h-2.5 rounded-full bg-[#e6f2fa] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#2584c4] transition-all duration-500"
            style={{ width: `${Math.min(100, (waterMl / Math.max(1, targets.waterMl)) * 100)}%` }}
          />
        </div>
      </section>

      {/* Upcoming Workout & Next Alarm */}
      <div className="grid grid-cols-1 gap-3">
        {nextWorkout && (
          <section className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  nextWorkout.completed
                    ? 'bg-[#e6f4ec] text-[#1f8a5b]'
                    : 'bg-[#fdf0e7] text-[#e87a3e]'
                }`}
              >
                <Dumbbell className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#5b6d62] uppercase tracking-wide">
                  Jadwal Olahraga
                </p>
                <p className="text-sm font-bold text-[#15221b] truncate">{nextWorkout.title}</p>
                <p className="text-xs text-[#5b6d62] flex items-center gap-1.5">
                  <Clock className="w-3 h-3" /> {nextWorkout.time} · {nextWorkout.durationMin} mnt · ~{nextWorkout.caloriesBurned} kkal
                </p>
              </div>
            </div>
            <button
              onClick={() => onToggleWorkout(nextWorkout.id)}
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-1 active:scale-95 transition ${
                nextWorkout.completed
                  ? 'bg-[#e6f4ec] text-[#166a45]'
                  : 'bg-[#1f8a5b] text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {nextWorkout.completed ? 'Selesai' : 'Tandai'}
            </button>
          </section>
        )}

        <section
          onClick={() => onNavigate('schedule')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('schedule')}
          className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#f4f7f3] text-[#1f8a5b] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#5b6d62] uppercase tracking-wide">
                Alarm Aktif ({activeAlarms.length})
              </p>
              <p className="text-sm font-bold text-[#15221b] truncate">
                {nextAlarm ? `${nextAlarm.time} — ${nextAlarm.label}` : 'Belum ada alarm aktif'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#90a096] shrink-0" />
        </section>
      </div>
    </div>
  );
}
