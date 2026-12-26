import { useState } from 'react';
import {
  Activity,
  Bell,
  BellRing,
  CheckCircle2,
  Circle,
  Clock,
  Dumbbell,
  HeartPulse,
  Plus,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { WORKOUT_PRESETS } from '../data/foods';
import { AlarmCategory, AlarmItem, HealthCheckLog, WorkoutItem } from '../types';
import { playAlarmChime, requestNotificationPermission } from '../utils/alarm';
import { createId, DAY_LABELS, formatDateID, getCurrentTime } from '../utils/date';

interface ScheduleViewProps {
  todayKey: string;
  workouts: WorkoutItem[];
  alarms: AlarmItem[];
  healthLogs: HealthCheckLog[];
  onToggleWorkout: (id: string) => void;
  onAddWorkout: (item: WorkoutItem) => void;
  onDeleteWorkout: (id: string) => void;
  onToggleAlarm: (id: string) => void;
  onAddAlarm: (alarm: AlarmItem) => void;
  onDeleteAlarm: (id: string) => void;
  onAddHealthLog: (log: HealthCheckLog) => void;
  onDeleteHealthLog: (id: string) => void;
}

const ALARM_META: Record<AlarmCategory, { label: string; emoji: string; badge: string }> = {
  olahraga: { label: 'Olahraga', emoji: '🏃', badge: 'bg-[#30220E] text-[#F5C542]' },
  kesehatan: { label: 'Cek Kesehatan', emoji: '🩺', badge: 'bg-[#381418] text-[#FF8A93]' },
  air: { label: 'Minum Air', emoji: '💧', badge: 'bg-[#102833] text-[#38BDF8]' },
  makan: { label: 'Waktu Makan', emoji: '🍽️', badge: 'bg-[#341619] text-[#F0B429]' },
  tidur: { label: 'Tidur', emoji: '😴', badge: 'bg-[#261E38] text-[#C4B5FD]' },
};

export function ScheduleView({
  todayKey,
  workouts,
  alarms,
  healthLogs,
  onToggleWorkout,
  onAddWorkout,
  onDeleteWorkout,
  onToggleAlarm,
  onAddAlarm,
  onDeleteAlarm,
  onAddHealthLog,
  onDeleteHealthLog,
}: ScheduleViewProps) {
  const [subTab, setSubTab] = useState<'olahraga' | 'alarm' | 'kesehatan'>('olahraga');
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [showAlarmModal, setShowAlarmModal] = useState(false);
  const [showHealthModal, setShowHealthModal] = useState(false);
  const [notifState, setNotifState] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Workout form
  const [wTitle, setWTitle] = useState('');
  const [wType, setWType] = useState<WorkoutItem['type']>('kardio');
  const [wTime, setWTime] = useState('17:00');
  const [wDuration, setWDuration] = useState(30);
  const [wCalories, setWCalories] = useState(180);

  // Alarm form
  const [aTime, setATime] = useState('06:30');
  const [aLabel, setALabel] = useState('');
  const [aCategory, setACategory] = useState<AlarmCategory>('olahraga');
  const [aDays, setADays] = useState<number[]>([1, 2, 3, 4, 5]);

  // Health form
  const [hWeight, setHWeight] = useState('');
  const [hSys, setHSys] = useState('');
  const [hDia, setHDia] = useState('');
  const [hSugar, setHSugar] = useState('');
  const [hSleep, setHSleep] = useState('');
  const [hNotes, setHNotes] = useState('');

  const sortedWorkouts = [...workouts].sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );
  const sortedAlarms = [...alarms].sort((a, b) => a.time.localeCompare(b.time));
  const sortedHealth = [...healthLogs].sort((a, b) =>
    `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)
  );

  const weightSeries = [...healthLogs]
    .filter((h) => typeof h.weightKg === 'number')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7);

  function handleSaveWorkout() {
    if (!wTitle.trim()) return;
    onAddWorkout({
      id: createId('wo'),
      date: todayKey,
      title: wTitle.trim(),
      type: wType,
      time: wTime,
      durationMin: Math.max(5, Number(wDuration) || 20),
      caloriesBurned: Math.max(10, Number(wCalories) || 100),
      completed: false,
    });
    setWTitle('');
    setShowWorkoutModal(false);
  }

  function handleSaveAlarm() {
    if (!aLabel.trim()) return;
    onAddAlarm({
      id: createId('al'),
      time: aTime,
      label: aLabel.trim(),
      category: aCategory,
      days: aDays.length > 0 ? aDays : [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      soundEnabled: true,
    });
    setALabel('');
    setShowAlarmModal(false);
  }

  function handleSaveHealth() {
    if (!hWeight && !hSys && !hSugar && !hSleep) return;
    onAddHealthLog({
      id: createId('hc'),
      date: todayKey,
      time: getCurrentTime(),
      weightKg: hWeight ? Number(hWeight) : undefined,
      systolic: hSys ? Number(hSys) : undefined,
      diastolic: hDia ? Number(hDia) : undefined,
      bloodSugar: hSugar ? Number(hSugar) : undefined,
      sleepHours: hSleep ? Number(hSleep) : undefined,
      notes: hNotes.trim() || undefined,
    });
    setHWeight('');
    setHSys('');
    setHDia('');
    setHSugar('');
    setHSleep('');
    setHNotes('');
    setShowHealthModal(false);
  }

  async function enableNotifs() {
    const perm = await requestNotificationPermission();
    setNotifState(perm);
    if (perm === 'granted') {
      playAlarmChime();
    }
  }

  function toggleDay(d: number) {
    setADays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)
    );
  }

  const todayBurned = workouts
    .filter((w) => w.date === todayKey && w.completed)
    .reduce((s, w) => s + w.caloriesBurned, 0);

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      <header className="pt-2">
        <h1 className="text-xl font-extrabold tracking-tight text-[#F7F1E8]">
          Olahraga, Alarm & Cek Sehat
        </h1>
        <p className="text-xs text-[#C0ABAE] mt-0.5">
          Atur rutinitas fisik, pengingat otomatis, dan catatan kesehatanmu
        </p>

        {/* Sub-tab switcher */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#24181A] p-1">
          {(
            [
              { id: 'olahraga', label: 'Olahraga', icon: Dumbbell },
              { id: 'alarm', label: 'Alarm', icon: Bell },
              { id: 'kesehatan', label: 'Cek Sehat', icon: HeartPulse },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                  active ? 'bg-[#341619] border border-[#F0B429]/45 text-[#F0B429] shadow-sm' : 'text-[#C0ABAE]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* OLAHRAGA */}
      {subTab === 'olahraga' && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-gradient-to-br from-[#C81D25] to-[#7F1016] border border-[#F0B429]/40 text-white p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-white/80">Kalori Terbakar Hari Ini</p>
              <p className="text-2xl font-extrabold">{todayBurned} kkal</p>
            </div>
            <button
              onClick={() => setShowWorkoutModal(true)}
              className="rounded-2xl bg-[#F0B429] text-[#1C0F11] px-3.5 py-2.5 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
            >
              <Plus className="w-4 h-4" /> Jadwal Baru
            </button>
          </div>

          <section className="space-y-2.5">
            {sortedWorkouts.map((wo) => (
              <div
                key={wo.id}
                className={`rounded-3xl border p-4 flex items-center justify-between gap-3 transition ${
                  wo.completed
                    ? 'bg-[#261A15] border-[#5E3B1E]'
                    : 'bg-[#1E1416] border-[#3B2529] shadow-sm'
                }`}
              >
                <button
                  onClick={() => onToggleWorkout(wo.id)}
                  aria-label={`Tandai ${wo.title}`}
                  className="shrink-0 text-[#C81D25]"
                >
                  {wo.completed ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <Circle className="w-6 h-6 text-[#6E565A]" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-bold truncate ${
                      wo.completed ? 'line-through text-[#C0ABAE]' : 'text-[#F7F1E8]'
                    }`}
                  >
                    {wo.title}
                  </p>
                  <p className="text-xs text-[#C0ABAE] flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-3 h-3" />
                    {wo.date === todayKey ? 'Hari ini' : formatDateID(wo.date).split(',')[0]} ·{' '}
                    {wo.time} · {wo.durationMin} mnt
                  </p>
                  {wo.notes && (
                    <p className="text-[11px] text-[#9F8B8E] mt-0.5 truncate">{wo.notes}</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="rounded-full bg-[#30220E] text-[#F5C542] px-2 py-0.5 text-[11px] font-bold">
                    {wo.caloriesBurned} kkal
                  </span>
                  <button
                    onClick={() => onDeleteWorkout(wo.id)}
                    aria-label="Hapus olahraga"
                    className="p-1 text-[#9B8689] hover:text-[#FF4D5A]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* ALARM */}
      {subTab === 'alarm' && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-4 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#F7F1E8] flex items-center gap-1.5">
                  <BellRing className="w-4 h-4 text-[#C81D25]" /> Pengingat Aktif di HP
                </p>
                <p className="text-xs text-[#C0ABAE] mt-0.5">
                  Status notifikasi:{' '}
                  <strong className={notifState === 'granted' ? 'text-[#C81D25]' : 'text-[#F0B429]'}>
                    {notifState === 'granted'
                      ? 'Aktif'
                      : notifState === 'denied'
                      ? 'Diblokir browser'
                      : 'Belum diaktifkan'}
                  </strong>
                </p>
              </div>
              <button
                onClick={() => playAlarmChime()}
                className="rounded-xl bg-[#261A1C] text-[#F7F1E8] px-2.5 py-2 text-xs font-semibold flex items-center gap-1 active:scale-95 transition"
              >
                <Volume2 className="w-3.5 h-3.5" /> Tes Nada
              </button>
            </div>
            {notifState !== 'granted' && notifState !== 'unsupported' && (
              <button
                onClick={() => void enableNotifs()}
                className="w-full rounded-2xl bg-[#341619] text-[#F0B429] py-2.5 text-xs font-bold"
              >
                Aktifkan Notifikasi Browser
              </button>
            )}
          </div>

          <button
            onClick={() => setShowAlarmModal(true)}
            className="w-full rounded-2xl bg-[#C81D25] text-white py-3 text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition"
          >
            <Plus className="w-4 h-4" /> Tambah Alarm Baru
          </button>

          <section className="space-y-2.5">
            {sortedAlarms.map((al) => {
              const meta = ALARM_META[al.category];
              return (
                <div
                  key={al.id}
                  className={`rounded-3xl bg-[#1E1416] border p-4 shadow-sm transition ${
                    al.enabled ? 'border-[#3B2529]' : 'border-[#2D1D20] opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-extrabold tracking-tight text-[#F7F1E8]">
                          {al.time}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                          {meta.emoji} {meta.label}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#F7F1E8] mt-1">{al.label}</p>
                      <div className="flex gap-1 mt-2">
                        {DAY_LABELS.map((dl, idx) => (
                          <span
                            key={dl}
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                              al.days.includes(idx)
                                ? 'bg-[#341619] text-[#F0B429]'
                                : 'bg-[#261A1C] text-[#735D61]'
                            }`}
                          >
                            {dl}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-3">
                      <button
                        onClick={() => onToggleAlarm(al.id)}
                        aria-label={`Aktifkan alarm ${al.label}`}
                        className={`w-12 h-7 rounded-full p-1 transition ${
                          al.enabled ? 'bg-[#C81D25]' : 'bg-[#493135]'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full shadow transition-transform ${
                            al.enabled ? 'translate-x-5 bg-[#F0B429]' : 'translate-x-0 bg-[#C0ABAE]'
                          }`}
                        />
                      </button>
                      <button
                        onClick={() => onDeleteAlarm(al.id)}
                        aria-label="Hapus alarm"
                        className="p-1 text-[#9B8689] hover:text-[#FF4D5A]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* CEK KESEHATAN */}
      {subTab === 'kesehatan' && (
        <div className="space-y-3">
          {/* Simple Weight Trend Chart */}
          {weightSeries.length >= 2 && (
            <section className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-bold text-[#F7F1E8] flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-[#22D3EE]" /> Tren Berat Badan
                </p>
                <span className="text-xs font-extrabold text-[#F0B429]">
                  {weightSeries[weightSeries.length - 1].weightKg} kg
                </span>
              </div>
              {(() => {
                const vals = weightSeries.map((d) => d.weightKg as number);
                const min = Math.min(...vals) - 0.5;
                const max = Math.max(...vals) + 0.5;
                const w = 320;
                const h = 90;
                const points = weightSeries.map((d, i) => {
                  const x = (i / Math.max(1, weightSeries.length - 1)) * (w - 28) + 14;
                  const y = h - 18 - (((d.weightKg as number) - min) / Math.max(0.1, max - min)) * (h - 32);
                  return { x, y, val: d.weightKg as number, label: d.date.slice(5) };
                });
                const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
                return (
                  <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-24">
                    <polyline
                      fill="none"
                      stroke="#22D3EE"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polyline}
                    />
                    {points.map((p, i) => (
                      <g key={i}>
                        <circle cx={p.x} cy={p.y} r="4.5" fill="#F0B429" stroke="#1E1416" strokeWidth="2" />
                        <text
                          x={p.x}
                          y={h - 2}
                          textAnchor="middle"
                          fontSize="9"
                          fill="#C0ABAE"
                        >
                          {p.label}
                        </text>
                      </g>
                    ))}
                  </svg>
                );
              })()}
            </section>
          )}

          <button
            onClick={() => setShowHealthModal(true)}
            className="w-full rounded-2xl bg-[#C81D25] text-white py-3 text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition"
          >
            <Plus className="w-4 h-4" /> Catat Cek Kesehatan
          </button>

          <section className="space-y-2.5">
            {sortedHealth.map((log) => (
              <div
                key={log.id}
                className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-4 shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold text-[#C0ABAE] capitalize">
                    {log.date === todayKey ? 'Hari Ini' : formatDateID(log.date)} · {log.time}
                  </p>
                  <button
                    onClick={() => onDeleteHealthLog(log.id)}
                    aria-label="Hapus catatan kesehatan"
                    className="p-1 text-[#9B8689] hover:text-[#FF4D5A]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-2xl bg-[#261A1C] p-2">
                    <p className="text-[10px] text-[#C0ABAE]">Berat</p>
                    <p className="text-xs font-extrabold text-[#F7F1E8]">
                      {log.weightKg ? `${log.weightKg}kg` : '-'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#381418] p-2">
                    <p className="text-[10px] text-[#FF9AA2]">Tensi</p>
                    <p className="text-xs font-extrabold text-[#F7F1E8]">
                      {log.systolic && log.diastolic ? `${log.systolic}/${log.diastolic}` : '-'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#30220E] p-2">
                    <p className="text-[10px] text-[#EAB308]">Gula</p>
                    <p className="text-xs font-extrabold text-[#F7F1E8]">
                      {log.bloodSugar ? `${log.bloodSugar}` : '-'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#261E38] p-2">
                    <p className="text-[10px] text-[#C4B5FD]">Tidur</p>
                    <p className="text-xs font-extrabold text-[#F7F1E8]">
                      {log.sleepHours ? `${log.sleepHours}j` : '-'}
                    </p>
                  </div>
                </div>
                {log.notes && (
                  <p className="text-xs text-[#C0ABAE] mt-2">Catatan: {log.notes}</p>
                )}
              </div>
            ))}
          </section>
        </div>
      )}

      {/* Modal Add Workout */}
      {showWorkoutModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end justify-center animate-fade-in">
          <div className="w-full max-w-[440px] bg-[#1E1416] rounded-t-3xl p-5 space-y-4 safe-bottom animate-slide-up">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Jadwal Olahraga Baru</h3>
              <button
                onClick={() => setShowWorkoutModal(false)}
                className="w-8 h-8 rounded-full bg-[#261A1C] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {WORKOUT_PRESETS.map((p) => (
                <button
                  key={p.title}
                  onClick={() => {
                    setWTitle(p.title);
                    setWType(p.type);
                    setWDuration(p.durationMin);
                    setWCalories(Math.round(p.durationMin * p.caloriesPerMin));
                  }}
                  className="shrink-0 rounded-full bg-[#261A1C] px-3 py-1.5 text-xs font-semibold text-[#F7F1E8]"
                >
                  {p.emoji} {p.title}
                </button>
              ))}
            </div>
            <input
              value={wTitle}
              onChange={(e) => setWTitle(e.target.value)}
              placeholder="Nama olahraga (mis. Jogging Pagi)"
              className="w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3.5 py-2.5 text-sm outline-none focus:border-[#C81D25]"
            />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Jam</label>
                <input
                  type="time"
                  value={wTime}
                  onChange={(e) => setWTime(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Durasi (mnt)</label>
                <input
                  type="number"
                  value={wDuration}
                  onChange={(e) => setWDuration(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Kalori</label>
                <input
                  type="number"
                  value={wCalories}
                  onChange={(e) => setWCalories(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-2.5 py-2 text-sm outline-none"
                />
              </div>
            </div>
            <button
              onClick={handleSaveWorkout}
              disabled={!wTitle.trim()}
              className="w-full rounded-2xl bg-[#C81D25] disabled:opacity-40 text-white py-3 text-sm font-bold"
            >
              Simpan Jadwal
            </button>
          </div>
        </div>
      )}

      {/* Modal Add Alarm */}
      {showAlarmModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end justify-center animate-fade-in">
          <div className="w-full max-w-[440px] bg-[#1E1416] rounded-t-3xl p-5 space-y-4 safe-bottom animate-slide-up">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Tambah Alarm Kesehatan</h3>
              <button
                onClick={() => setShowAlarmModal(false)}
                className="w-8 h-8 rounded-full bg-[#261A1C] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="time"
              value={aTime}
              onChange={(e) => setATime(e.target.value)}
              className="w-full text-center text-3xl font-extrabold rounded-2xl bg-[#261A1C] py-3 outline-none"
            />
            <input
              value={aLabel}
              onChange={(e) => setALabel(e.target.value)}
              placeholder="Label alarm (mis. Cek Tensi / Minum Air)"
              className="w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3.5 py-2.5 text-sm outline-none focus:border-[#C81D25]"
            />
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(ALARM_META) as AlarmCategory[]).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setACategory(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    aCategory === cat
                      ? 'bg-[#C81D25] text-white'
                      : 'bg-[#261A1C] text-[#C0ABAE]'
                  }`}
                >
                  {ALARM_META[cat].emoji} {ALARM_META[cat].label}
                </button>
              ))}
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#C0ABAE] mb-1.5">Ulangi hari:</p>
              <div className="grid grid-cols-7 gap-1">
                {DAY_LABELS.map((dl, idx) => (
                  <button
                    key={dl}
                    onClick={() => toggleDay(idx)}
                    className={`rounded-xl py-2 text-[11px] font-bold ${
                      aDays.includes(idx)
                        ? 'bg-[#341619] text-[#F0B429] border border-[#C81D25]/30'
                        : 'bg-[#261A1C] text-[#927D80]'
                    }`}
                  >
                    {dl}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={handleSaveAlarm}
              disabled={!aLabel.trim()}
              className="w-full rounded-2xl bg-[#C81D25] disabled:opacity-40 text-white py-3 text-sm font-bold"
            >
              Simpan Alarm
            </button>
          </div>
        </div>
      )}

      {/* Modal Add Health Log */}
      {showHealthModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end justify-center animate-fade-in">
          <div className="w-full max-w-[440px] bg-[#1E1416] rounded-t-3xl p-5 space-y-4 safe-bottom animate-slide-up">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Catat Cek Kesehatan</h3>
              <button
                onClick={() => setShowHealthModal(false)}
                className="w-8 h-8 rounded-full bg-[#261A1C] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Berat Badan (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={hWeight}
                  onChange={(e) => setHWeight(e.target.value)}
                  placeholder="71.5"
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Jam Tidur (jam)</label>
                <input
                  type="number"
                  step="0.5"
                  value={hSleep}
                  onChange={(e) => setHSleep(e.target.value)}
                  placeholder="7.5"
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Tensi Atas / Sistol</label>
                <input
                  type="number"
                  value={hSys}
                  onChange={(e) => setHSys(e.target.value)}
                  placeholder="120"
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Tensi Bawah / Diastol</label>
                <input
                  type="number"
                  value={hDia}
                  onChange={(e) => setHDia(e.target.value)}
                  placeholder="80"
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#C0ABAE]">Gula Darah (mg/dL)</label>
              <input
                type="number"
                value={hSugar}
                onChange={(e) => setHSugar(e.target.value)}
                placeholder="95"
                className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none"
              />
            </div>
            <input
              value={hNotes}
              onChange={(e) => setHNotes(e.target.value)}
              placeholder="Catatan kondisi badan (opsional)"
              className="w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none"
            />
            <button
              onClick={handleSaveHealth}
              disabled={!hWeight && !hSys && !hSugar && !hSleep}
              className="w-full rounded-2xl bg-[#C81D25] disabled:opacity-40 text-white py-3 text-sm font-bold"
            >
              Simpan Cek Kesehatan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
