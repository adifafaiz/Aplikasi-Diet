import { useState } from 'react';
import { KeyRound, RotateCcw, Smartphone, X } from 'lucide-react';
import { ActivityLevel, DietGoal, Gender, UserProfile } from '../types';
import { calculateTargets } from '../utils/nutrition';

interface ProfileModalProps {
  profile: UserProfile;
  onSave: (profile: UserProfile) => void;
  onResetDemo: () => void;
  onRestartOnboarding: () => void;
  onClose: () => void;
}

export function ProfileModal({
  profile,
  onSave,
  onResetDemo,
  onRestartOnboarding,
  onClose,
}: ProfileModalProps) {
  const [form, setForm] = useState<UserProfile>(profile);
  const targets = calculateTargets(form);

  function handleSubmit() {
    onSave(form);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center animate-fade-in">
      <div className="w-full max-w-[440px] max-h-[90dvh] bg-[#f4f7f3] rounded-t-3xl flex flex-col overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#e2e8e0]">
          <div>
            <h2 className="text-base font-extrabold text-[#15221b]">Profil & Target Diet</h2>
            <p className="text-xs text-[#5b6d62]">Kalori dihitung otomatis dengan rumus Mifflin-St Jeor</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup profil"
            className="w-8 h-8 rounded-full bg-[#f4f7f3] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Computed Target Preview */}
          <div className="rounded-3xl bg-[#1f8a5b] text-white p-4 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-[10px] text-white/75">Target Harian</p>
              <p className="text-lg font-extrabold">{targets.calories}</p>
              <p className="text-[10px] text-white/75">kkal</p>
            </div>
            <div>
              <p className="text-[10px] text-white/75">BMI</p>
              <p className="text-lg font-extrabold">{targets.bmi}</p>
              <p className="text-[10px] text-white/75">{targets.bmiLabel}</p>
            </div>
            <div>
              <p className="text-[10px] text-white/75">TDEE</p>
              <p className="text-lg font-extrabold">{targets.tdee}</p>
              <p className="text-[10px] text-white/75">kkal</p>
            </div>
          </div>

          {/* Basic info */}
          <section className="rounded-3xl bg-white border border-[#e2e8e0] p-4 space-y-3">
            <div>
              <label className="text-xs font-semibold text-[#5b6d62]">Nama Panggilan</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3 py-2 text-sm outline-none focus:border-[#1f8a5b]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['male', 'female'] as Gender[]).map((g) => (
                <button
                  key={g}
                  onClick={() => setForm({ ...form, gender: g })}
                  className={`rounded-xl py-2 text-xs font-bold ${
                    form.gender === g
                      ? 'bg-[#1f8a5b] text-white'
                      : 'bg-[#f4f7f3] text-[#5b6d62]'
                  }`}
                >
                  {g === 'male' ? 'Laki-laki' : 'Perempuan'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Umur</label>
                <input
                  type="number"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: Number(e.target.value) || 20 })}
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Tinggi (cm)</label>
                <input
                  type="number"
                  value={form.heightCm}
                  onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) || 160 })}
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Berat Saat Ini (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  value={form.weightKg}
                  onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) || 60 })}
                  className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5b6d62]">Berat Target (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  value={form.targetWeightKg}
                  onChange={(e) =>
                    setForm({ ...form, targetWeightKg: Number(e.target.value) || 60 })
                  }
                  className="mt-1 w-full rounded-xl bg-[#fdf0e7] border border-[#f2ceb6] px-2.5 py-2 text-sm font-semibold text-[#9e471a] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#5b6d62]">Tujuan Diet</label>
              <div className="grid grid-cols-3 gap-1.5 mt-1">
                {(
                  [
                    { id: 'lose', label: 'Turun BB' },
                    { id: 'maintain', label: 'Jaga BB' },
                    { id: 'gain', label: 'Naik Otot' },
                  ] as Array<{ id: DietGoal; label: string }>
                ).map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setForm({ ...form, goal: g.id })}
                    className={`rounded-xl py-2 text-xs font-bold ${
                      form.goal === g.id
                        ? 'bg-[#e6f4ec] text-[#166a45] border border-[#1f8a5b]/40'
                        : 'bg-[#f4f7f3] text-[#5b6d62]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#5b6d62]">Tingkat Aktivitas</label>
              <select
                value={form.activityLevel}
                onChange={(e) =>
                  setForm({ ...form, activityLevel: e.target.value as ActivityLevel })
                }
                className="mt-1 w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3 py-2 text-sm outline-none"
              >
                <option value="sedentary">Jarang olahraga / banyak duduk</option>
                <option value="light">Ringan (olahraga 1–3x / minggu)</option>
                <option value="moderate">Sedang (olahraga 3–5x / minggu)</option>
                <option value="active">Aktif (olahraga 6–7x / minggu)</option>
              </select>
            </div>
          </section>

          {/* Optional Gemini Key */}
          <section className="rounded-3xl bg-white border border-[#e2e8e0] p-4 space-y-2">
            <p className="text-xs font-bold text-[#15221b] flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#1f8a5b]" /> Integrasi Gemini AI (Opsional)
            </p>
            <p className="text-[11px] text-[#5b6d62] leading-relaxed">
              Kosongkan jika ingin memakai mode lokal/demo. Isi API Key Gemini agar scan foto makanan memakai AI vision asli & chat AI lebih bebas. Key hanya disimpan di HP/browser ini.
            </p>
            <input
              type="password"
              value={form.geminiApiKey}
              onChange={(e) => setForm({ ...form, geminiApiKey: e.target.value })}
              placeholder="AIza..."
              className="w-full rounded-xl bg-[#f4f7f3] border border-[#e2e8e0] px-3 py-2 text-xs outline-none focus:border-[#1f8a5b]"
            />
          </section>

          {/* PWA Hint */}
          <section className="rounded-3xl bg-[#e6f4ec] border border-[#cce3d4] p-4 text-xs text-[#165336] flex gap-2.5">
            <Smartphone className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Pasang di Layar Utama HP:</strong> Buka lewat Chrome (Android) → menu ⋮ →{' '}
              <em>Tambahkan ke layar utama</em>, atau Safari (iPhone) → Bagikan → <em>Add to Home Screen</em>.
            </p>
          </section>

          <button
            onClick={() => {
              onRestartOnboarding();
              onClose();
            }}
            className="w-full rounded-2xl bg-[#e6f4ec] text-[#166a45] py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Ulangi Setup Awal (BB, Tinggi & Rencana)
          </button>

          <button
            onClick={() => {
              onResetDemo();
              onClose();
            }}
            className="w-full rounded-2xl bg-white border border-[#e2e8e0] text-[#b42c2c] py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Data Contoh Awal
          </button>
        </div>

        <div className="p-4 bg-white border-t border-[#e2e8e0] safe-bottom">
          <button
            onClick={handleSubmit}
            className="w-full rounded-2xl bg-[#1f8a5b] text-white py-3 text-sm font-bold"
          >
            Simpan Pengaturan
          </button>
        </div>
      </div>
    </div>
  );
}
