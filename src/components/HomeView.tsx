import {
  Bell,
  Camera,
  ChevronRight,
  Download,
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
  isInstalled: boolean;
  onOpenInstall: () => void;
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
  isInstalled,
  onOpenInstall,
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
      color: 'bg-[#C81D25]',
      track: 'bg-[#341619]',
    },
    {
      label: 'Karbo',
      value: totals.carbs,
      target: targets.carbs,
      unit: 'g',
      color: 'bg-[#F0B429]',
      track: 'bg-[#30220E]',
    },
    {
      label: 'Lemak',
      value: totals.fat,
      target: targets.fat,
      unit: 'g',
      color: 'bg-[#F5C542]',
      track: 'bg-[#332912]',
    },
    {
      label: 'Serat',
      value: totals.fiber,
      target: targets.fiber,
      unit: 'g',
      color: 'bg-[#0EA5E9]',
      track: 'bg-[#102833]',
    },
  ];

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      {/* Header */}
      <header className="flex items-center justify-between pt-2">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F0B429] flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-[#22D3EE] shadow-[0_0_8px_#22D3EE]" />
            Iron Healty
            <span className="text-[#9F8B8E] font-medium normal-case tracking-normal">
              · {formatDateID(todayKey)}
            </span>
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-[#F7F1E8] mt-0.5">
            Halo, {profile.name} 👋
          </h1>
        </div>
        <button
          onClick={onOpenProfile}
          aria-label="Buka profil"
          className="flex items-center gap-2 rounded-full bg-[#1E1416] border border-[#F0B429]/45 pl-3 pr-1.5 py-1.5 shadow-sm active:scale-95 transition"
        >
          <span className="text-xs font-bold text-[#F0B429]">BMI {targets.bmi}</span>
          <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D61F26] to-[#8F1119] border border-[#F0B429]/60 text-white font-bold text-sm flex items-center justify-center">
            {profile.name.charAt(0).toUpperCase() || 'I'}
          </span>
        </button>
      </header>

      {/* Main Calorie Ring Card */}
      <section className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#341619] px-2.5 py-1 text-[11px] font-semibold text-[#F0B429]">
              <Flame className="w-3.5 h-3.5" />
              {profile.goal === 'lose'
                ? 'Mode Defisit Kalori'
                : profile.goal === 'gain'
                ? 'Mode Naik Massa Otot'
                : 'Mode Jaga Berat'}
            </span>
          </div>
          <span className="text-xs font-semibold text-[#C0ABAE]">
            {profile.weightKg}kg → <strong className="text-[#F7F1E8]">{profile.targetWeightKg}kg</strong>
            <span className="mx-1.5 text-[#52383C]">·</span>
            Skor{' '}
            <strong className={score >= 75 ? 'text-[#22D3EE]' : 'text-[#F0B429]'}>{score}</strong>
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
                stroke="#2D1D20"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={remaining < 0 ? '#FF4D5A' : '#22D3EE'}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ filter: remaining < 0 ? 'drop-shadow(0 0 6px rgba(255,77,90,0.65))' : 'drop-shadow(0 0 8px rgba(34,211,238,0.55))' }}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-[#C0ABAE]">
                {remaining >= 0 ? 'Sisa Kalori' : 'Melebihi'}
              </span>
              <span
                className={`text-2xl font-extrabold leading-tight tracking-tight ${
                  remaining < 0 ? 'text-[#FF4D5A]' : 'text-[#F7F1E8]'
                }`}
              >
                {Math.abs(remaining)}
              </span>
              <span className="text-[11px] text-[#C0ABAE]">kkal</span>
            </div>
          </div>

          {/* Right stats */}
          <div className="flex-1 space-y-2.5 text-sm">
            <div className="rounded-2xl bg-[#261A1C] px-3 py-2">
              <p className="text-[11px] text-[#C0ABAE]">Masuk</p>
              <p className="font-bold text-[#F7F1E8]">{Math.round(totals.calories)} kkal</p>
            </div>
            <div className="rounded-2xl bg-[#30220E] px-3 py-2">
              <p className="text-[11px] text-[#EAB308]">Terbakar (Olahraga)</p>
              <p className="font-bold text-[#F5C542]">{burnedCalories} kkal</p>
            </div>
            <div className="flex items-center justify-between px-1 text-xs text-[#C0ABAE]">
              <span>Target</span>
              <strong className="text-[#F7F1E8]">{effectiveTarget} kkal</strong>
            </div>
          </div>
        </div>

        {/* Macros */}
        <div className="grid grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-[#2F1F22]">
          {macros.map((m) => {
            const pct = Math.min(100, Math.round((m.value / Math.max(1, m.target)) * 100));
            return (
              <div key={m.label} className="space-y-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-medium text-[#C0ABAE]">{m.label}</span>
                </div>
                <div className={`h-2 rounded-full ${m.track} overflow-hidden`}>
                  <div
                    className={`h-full rounded-full ${m.color} transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] font-semibold text-[#F7F1E8]">
                  {Math.round(m.value)}
                  <span className="text-[#9F8B8E] font-normal">/{m.target}{m.unit}</span>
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
          className="flex items-center gap-3 rounded-2xl bg-[#C81D25] text-white p-3.5 shadow-sm active:scale-[0.98] transition text-left"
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
          className="flex items-center gap-3 rounded-2xl bg-[#1E1416] border border-[#3B2529] text-[#F7F1E8] p-3.5 shadow-sm active:scale-[0.98] transition text-left"
        >
          <span className="w-10 h-10 rounded-xl bg-[#341619] text-[#C81D25] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">Cek Gizi AI</p>
            <p className="text-[11px] text-[#C0ABAE]">Berlebih / kurang apa?</p>
          </div>
        </button>
      </div>

      {/* AI Daily Insight Card */}
      <section
        onClick={() => onNavigate('ai')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onNavigate('ai')}
        className="rounded-3xl bg-gradient-to-br from-[#2E1417] to-[#221618] border border-[#69262A] p-4 cursor-pointer active:scale-[0.99] transition"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-[#F0B429]">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wide">Analisis AI Hari Ini</span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#F0B429]" />
        </div>
        <p className="text-sm font-semibold text-[#F7F1E8] mt-2 leading-snug">{headline}</p>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {excesses.slice(0, 2).map((ex) => (
            <span
              key={ex.nutrient}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                ex.severity === 'high'
                  ? 'bg-[#381418] text-[#FF8A93]'
                  : 'bg-[#30220E] text-[#F5C542]'
              }`}
            >
              ↑ {ex.nutrient}
            </span>
          ))}
          {deficiencies.slice(0, 2).map((df) => (
            <span
              key={df.nutrient}
              className="rounded-full bg-[#102833] text-[#38BDF8] px-2.5 py-0.5 text-[11px] font-semibold"
            >
              ↓ {df.nutrient}
            </span>
          ))}
          {excesses.length === 0 && deficiencies.length === 0 && (
            <span className="rounded-full bg-[#1E1416] text-[#C81D25] px-2.5 py-0.5 text-[11px] font-semibold">
              ✓ Gizi harian seimbang
            </span>
          )}
        </div>
      </section>

      {/* Water Tracker */}
      <section className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#102833] text-[#0EA5E9] flex items-center justify-center">
              <Droplets className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#F7F1E8]">Air Putih</p>
              <p className="text-xs text-[#C0ABAE]">
                {waterMl} / {targets.waterMl} ml ({Math.round((waterMl / Math.max(1, targets.waterMl)) * 100)}%)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onAddWater(-250)}
              aria-label="Kurangi air"
              className="w-9 h-9 rounded-xl bg-[#261A1C] text-[#F7F1E8] flex items-center justify-center active:scale-90 transition"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={() => onAddWater(250)}
              className="h-9 px-3 rounded-xl bg-[#0EA5E9] text-white text-xs font-bold flex items-center gap-1 active:scale-95 transition"
            >
              <Plus className="w-3.5 h-3.5" /> 250ml
            </button>
          </div>
        </div>
        <div className="mt-3 h-2.5 rounded-full bg-[#102833] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0EA5E9] transition-all duration-500"
            style={{ width: `${Math.min(100, (waterMl / Math.max(1, targets.waterMl)) * 100)}%` }}
          />
        </div>
      </section>

      {/* Upcoming Workout & Next Alarm */}
      <div className="grid grid-cols-1 gap-3">
        {nextWorkout && (
          <section className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-4 shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  nextWorkout.completed
                    ? 'bg-[#341619] text-[#C81D25]'
                    : 'bg-[#30220E] text-[#F0B429]'
                }`}
              >
                <Dumbbell className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#C0ABAE] uppercase tracking-wide">
                  Jadwal Olahraga
                </p>
                <p className="text-sm font-bold text-[#F7F1E8] truncate">{nextWorkout.title}</p>
                <p className="text-xs text-[#C0ABAE] flex items-center gap-1.5">
                  <Clock className="w-3 h-3" /> {nextWorkout.time} · {nextWorkout.durationMin} mnt · ~{nextWorkout.caloriesBurned} kkal
                </p>
              </div>
            </div>
            <button
              onClick={() => onToggleWorkout(nextWorkout.id)}
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-1 active:scale-95 transition ${
                nextWorkout.completed
                  ? 'bg-[#341619] text-[#F0B429]'
                  : 'bg-[#C81D25] text-white'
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
          className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-4 shadow-sm flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#261A1C] text-[#C81D25] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#C0ABAE] uppercase tracking-wide">
                Alarm Aktif ({activeAlarms.length})
              </p>
              <p className="text-sm font-bold text-[#F7F1E8] truncate">
                {nextAlarm ? `${nextAlarm.time} — ${nextAlarm.label}` : 'Belum ada alarm aktif'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#9B8689] shrink-0" />
        </section>

        {!isInstalled && (
          <button
            type="button"
            onClick={onOpenInstall}
            className="w-full rounded-3xl bg-gradient-to-r from-[#341619] via-[#261618] to-[#30220E] border border-[#F0B429]/50 p-4 shadow-sm flex items-center justify-between gap-3 text-left active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="./icon-192.png"
                alt="Iron Healty"
                className="w-11 h-11 rounded-2xl border border-[#F0B429]/50 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#F0B429]">Download Aplikasi</p>
                <p className="text-xs text-[#C0ABAE] truncate">
                  Pasang Iron Healty di layar utama HP
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-xl bg-[#F0B429] text-[#1A0D0E] px-3 py-2 text-xs font-extrabold flex items-center gap-1">
              <Download className="w-3.5 h-3.5" /> Install
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
