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
  olahraga: { label: 'Olahraga', emoji: '🏃', badge: 'bg-[#fdf0e7] text-[#b5551e]' },
  kesehatan: { label: 'Cek Kesehatan', emoji: '🩺', badge: 'bg-[#fbeaea] text-[#b42c2c]' },
  air: { label: 'Minum Air', emoji: '💧', badge: 'bg-[#e6f2fa] text-[#1d6699]' },
  makan: { label: 'Waktu Makan', emoji: '🍽️', badge: 'bg-[#e6f4ec] text-[#166a45]' },
  tidur: { label: 'Tidur', emoji: '😴', badge: 'bg-[#efecfa] text-[#55429e]' },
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
        <h1 className="text-xl font-extrabold tracking-tight text-[#15221b]">
          Olahraga, Alarm & Cek Sehat
        </h1>
        <p className="text-xs text-[#5b6d62] mt-0.5">
          Atur rutinitas fisik, pengingat otomatis, dan catatan kesehatanmu
        </p>

        {/* Sub-tab switcher */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#e7ede5] p-1">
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
                  active ? 'bg-white text-[#1f8a5b] shadow-sm' : 'text-[#5b6d62]'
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
          <div className="rounded-3xl bg-[#1f8a5b] text-white p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-white/80">Kalori Terbakar Hari Ini</p>
              <p className="text-2xl font-extrabold">{todayBurned} kkal</p>
            </div>
            <button
              onClick={() => setShowWorkoutModal(true)}
              className="rounded-2xl bg-white text-[#166a45] px-3.5 py-2.5 text-xs font-bold flex items-center gap-1 active:scale-95 transition"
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
                    ? 'bg-[#eef6f0] border-[#cce3d4]'
                    : 'bg-white border-[#e2e8e0] shadow-sm'
                }`}
              >
                <button
                  onClick={() => onToggleWorkout(wo.id)}
                  aria-label={`Tandai ${wo.title}`}
                  className="shrink-0 text-[#1f8a5b]"
                >
                  {wo.completed ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <Circle className="w-6 h-6 text-[#b3c0b7]" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-bold truncate ${
                      wo.completed ? 'line-through text-[#5b6d62]' : 'text-[#15221b]'
                    }`}
                  >
                    {wo.title}
                  </p>
                  <p className="text-xs text-[#5b6d62] flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-3 h-3" />
                    {wo.date === todayKey ? 'Hari ini' : formatDateID(wo.date).split(',')[0]} ·{' '}
                    {wo.time} · {wo.durationMin} mnt
                  </p>
                  {wo.notes && (
                    <p className="text-[11px] text-[#7c8c82] mt-0.5 truncate">{wo.notes}</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="rounded-full bg-[#fdf0e7] text-[#b5551e] px-2 py-0.5 text-[11px] font-bold">
                    {wo.caloriesBurned} kkal
                  </span>
                  <button
                    onClick={() => onDeleteWorkout(wo.id)}
                    aria-label="Hapus olahraga"
                    className="p-1 text-[#90a096] hover:text-[#d14343]"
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
          <div className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#15221b] flex items-center gap-1.5">
                  <BellRing className="w-4 h-4 text-[#1f8a5b]" /> Pengingat Aktif di HP
                </p>
                <p className="text-xs text-[#5b6d62] mt-0.5">
                  Status notifikasi:{' '}
                  <strong className={notifState === 'granted' ? 'text-[#1f8a5b]' : 'text-[#e87a3e]'}>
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
                className="rounded-xl bg-[#f4f7f3] text-[#15221b] px-2.5 py-2 text-xs font-semibold flex items-center gap-1 active:scale-95 transition"
              >
                <Volume2 className="w-3.5 h-3.5" /> Tes Nada
              </button>
            </div>
            {notifState !== 'granted' && notifState !== 'unsupported' && (
              <button
                onClick={() => void enableNotifs()}
                className="w-full rounded-2xl bg-[#e6f4ec] text-[#166a45] py-2.5 text-xs font-bold"
              >
                Aktifkan Notifikasi Browser
              </button>
            )}
          </div>

          <button
            onClick={() => setShowAlarmModal(true)}
            className="w-full rounded-2xl bg-[#1f8a5b] text-white py-3 text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition"
          >
            <Plus className="w-4 h-4" /> Tambah Alarm Baru
          </button>

          <section className="space-y-2.5">
            {sortedAlarms.map((al) => {
              const meta = ALARM_META[al.category];
              return (
                <div
                  key={al.id}
                  className={`rounded-3xl bg-white border p-4 shadow-sm transition ${
                    al.enabled ? 'border-[#e2e8e0]' : 'border-[#edf2ec] opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-extrabold tracking-tight text-[#15221b]">
                          {al.time}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                          {meta.emoji} {meta.label}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#15221b] mt-1">{al.label}</p>
                      <div className="flex gap-1 mt-2">
                        {DAY_LABELS.map((dl, idx) => (
                          <span
                            key={dl}
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                              al.days.includes(idx)
                                ? 'bg-[#e6f4ec] text-[#166a45]'
                                : 'bg-[#f4f7f3] text-[#a6b4aa]'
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
                          al.enabled ? 'bg-[#1f8a5b]' : 'bg-[#d4ddd2]'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            al.enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                      <button
                        onClick={() => onDeleteAlarm(al.id)}
                        aria-label="Hapus alarm"
                        className="p-1 text-[#90a096] hover:text-[#d14343]"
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
            <section className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-bold text-[#15221b] flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-[#1f8a5b]" /> Tren Berat Badan
                </p>
                <span className="text-xs font-extrabold text-[#1f8a5b]">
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
                      stroke="#1f8a5b"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polyline}
                    />
                    {points.map((p, i) => (
                      <g key={i}>
                        <circle cx={p.x} cy={p.y} r="4.5" fill="#1f8a5b" stroke="#fff" strokeWidth="2" />
                        <text
                          x={p.x}
                          y={h - 2}
                          textAnchor="middle"
                          fontSize="9"
                          fill="#5b6d62"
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
            className="w-full rounded-2xl bg-[#1f8a5b] text-white py-3 text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition"
          >
            <Plus className="w-4 h-4" /> Catat Cek Kesehatan
          </button>

          <section className="space-y-2.5">
            {sortedHealth.map((log) => (
              <div
                key={log.id}
                className="rounded-3xl bg-white border border-[#e2e8e0] p-4 shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold text-[#5b6d62] capitalize">
                    {log.date === todayKey ? 'Hari Ini' : formatDateID(log.date)} · {log.time}
                  </p>
                  <button
                    onClick={() => onDeleteHealthLog(log.id)}
                    aria-label="Hapus catatan kesehatan"
                    className="p-1 text-[#90a096] hover:text-[#d14343]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-2xl bg-[#f4f7f3] p-2">
                    <p className="text-[10px] text-[#5b6d62]">Berat</p>
                    <p className="text-xs font-extrabold text-[#15221b]">
                      {log.weightKg ? `${log.weightKg}kg` : '-'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#fbeaea] p-2">
                    <p className="text-[10px] text-[#8d3333]">Tensi</p>
                    <p className="text-xs font-extrabold text-[#15221b]">
                      {log.systolic && log.diastolic ? `${log.systolic}/${log.diastolic}` : '-'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#fdf0e7] p-2">
                    <p className="text-[10px] text-[#a05226]">Gula</p>
                    <p className="text-xs font-extrabold text-[#15221b]">
                      {log.bloodSugar ? `${log.bloodSugar}` : '-'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#efecfa] p-2">
                    <p className="text-[10px] text-[#55429e]">Tidur</p>
                    <p className="text-xs font-extrabold text-[#15221b]">
                      {log.sleepHours ? `${log.sleepHours}j` : '-'}
                    </p>
                  </div>
                </div>
                {log.notes && (
                  <p className="text-xs text-[#5b6d62] mt-2">Catatan: {log.notes}</p>
                )}
              </div>
            ))}
          </section>
        </div>
      )}

      {/* Modal Add Workout */}
      {showWorkoutModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end justify-center animate-fade-in">
          <div className="w-full max-w-[440px] bg-white rounded-t-3xl p-5 space-y-4 safe-bottom animate-slide-up">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Jadwal Olahraga Baru</h3>
              <button
                onClick={() => setShowWorkoutModal(false)}
                className="w-8 h-8 rounded-full bg-[#f4f7f3] flex items-center justify-center"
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
                  className="shrink-0 rounded-full bg-[#f4f7f3] px-3 py-1.5 text-xs font-semibold text-[#15221b]"
                >
                  {p.emoji} {p.title}
                </button>
              ))}
            </div>
            <input
              value={wTitle}
              onChange={(e) => setWTitle(e.target.value)}
              placeholder="Nama olahraga (mis. Jogging Pagi)"
              className="w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3.5 py-2.5 text-sm outline-none focus:border-[#1f8a5b]"
            />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Jam</label>
                <input
                  type="time"
                  value={wTime}
                  onChange={(e) => setWTime(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Durasi (mnt)</label>
                <input
                  type="number"
                  value={wDuration}
                  onChange={(e) => setWDuration(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Kalori</label>
                <input
                  type="number"
                  value={wCalories}
                  onChange={(e) => setWCalories(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-2.5 py-2 text-sm outline-none"
                />
              </div>
            </div>
            <button
              onClick={handleSaveWorkout}
              disabled={!wTitle.trim()}
              className="w-full rounded-2xl bg-[#1f8a5b] disabled:opacity-40 text-white py-3 text-sm font-bold"
            >
              Simpan Jadwal
            </button>
          </div>
        </div>
      )}

      {/* Modal Add Alarm */}
      {showAlarmModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end justify-center animate-fade-in">
          <div className="w-full max-w-[440px] bg-white rounded-t-3xl p-5 space-y-4 safe-bottom animate-slide-up">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Tambah Alarm Kesehatan</h3>
              <button
                onClick={() => setShowAlarmModal(false)}
                className="w-8 h-8 rounded-full bg-[#f4f7f3] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="time"
              value={aTime}
              onChange={(e) => setATime(e.target.value)}
              className="w-full text-center text-3xl font-extrabold rounded-2xl bg-[#f4f7f3] py-3 outline-none"
            />
            <input
              value={aLabel}
              onChange={(e) => setALabel(e.target.value)}
              placeholder="Label alarm (mis. Cek Tensi / Minum Air)"
              className="w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3.5 py-2.5 text-sm outline-none focus:border-[#1f8a5b]"
            />
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(ALARM_META) as AlarmCategory[]).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setACategory(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    aCategory === cat
                      ? 'bg-[#1f8a5b] text-white'
                      : 'bg-[#f4f7f3] text-[#5b6d62]'
                  }`}
                >
                  {ALARM_META[cat].emoji} {ALARM_META[cat].label}
                </button>
              ))}
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#5b6d62] mb-1.5">Ulangi hari:</p>
              <div className="grid grid-cols-7 gap-1">
                {DAY_LABELS.map((dl, idx) => (
                  <button
                    key={dl}
                    onClick={() => toggleDay(idx)}
                    className={`rounded-xl py-2 text-[11px] font-bold ${
                      aDays.includes(idx)
                        ? 'bg-[#e6f4ec] text-[#166a45] border border-[#1f8a5b]/30'
                        : 'bg-[#f4f7f3] text-[#8d9d93]'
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
              className="w-full rounded-2xl bg-[#1f8a5b] disabled:opacity-40 text-white py-3 text-sm font-bold"
            >
              Simpan Alarm
            </button>
          </div>
        </div>
      )}

      {/* Modal Add Health Log */}
      {showHealthModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end justify-center animate-fade-in">
          <div className="w-full max-w-[440px] bg-white rounded-t-3xl p-5 space-y-4 safe-bottom animate-slide-up">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Catat Cek Kesehatan</h3>
              <button
                onClick={() => setShowHealthModal(false)}
                className="w-8 h-8 rounded-full bg-[#f4f7f3] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Berat Badan (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={hWeight}
                  onChange={(e) => setHWeight(e.target.value)}
                  placeholder="71.5"
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Jam Tidur (jam)</label>
                <input
                  type="number"
                  step="0.5"
                  value={hSleep}
                  onChange={(e) => setHSleep(e.target.value)}
                  placeholder="7.5"
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Tensi Atas / Sistol</label>
                <input
                  type="number"
                  value={hSys}
                  onChange={(e) => setHSys(e.target.value)}
                  placeholder="120"
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Tensi Bawah / Diastol</label>
                <input
                  type="number"
                  value={hDia}
                  onChange={(e) => setHDia(e.target.value)}
                  placeholder="80"
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#5b6d62]">Gula Darah (mg/dL)</label>
              <input
                type="number"
                value={hSugar}
                onChange={(e) => setHSugar(e.target.value)}
                placeholder="95"
                className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3 py-2 text-sm outline-none"
              />
            </div>
            <input
              value={hNotes}
              onChange={(e) => setHNotes(e.target.value)}
              placeholder="Catatan kondisi badan (opsional)"
              className="w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3 py-2 text-sm outline-none"
            />
            <button
              onClick={handleSaveHealth}
              disabled={!hWeight && !hSys && !hSugar && !hSleep}
              className="w-full rounded-2xl bg-[#1f8a5b] disabled:opacity-40 text-white py-3 text-sm font-bold"
            >
              Simpan Cek Kesehatan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
