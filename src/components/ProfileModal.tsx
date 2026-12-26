import { useState } from 'react';
import { Download, KeyRound, RotateCcw, Smartphone, X } from 'lucide-react';
import { ActivityLevel, DietGoal, Gender, UserProfile } from '../types';
import { calculateTargets } from '../utils/nutrition';

interface ProfileModalProps {
  profile: UserProfile;
  canInstall: boolean;
  isInstalled: boolean;
  onInstallApp: () => void;
  onSave: (profile: UserProfile) => void;
  onResetDemo: () => void;
  onRestartOnboarding: () => void;
  onClose: () => void;
}

export function ProfileModal({
  profile,
  canInstall,
  isInstalled,
  onInstallApp,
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
      <div className="w-full max-w-[440px] max-h-[90dvh] bg-[#261A1C] rounded-t-3xl flex flex-col overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between px-5 py-4 bg-[#1E1416] border-b border-[#3B2529]">
          <div>
            <h2 className="text-base font-extrabold text-[#F7F1E8]">Profil & Target Diet</h2>
            <p className="text-xs text-[#C0ABAE]">Kalori dihitung otomatis dengan rumus Mifflin-St Jeor</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup profil"
            className="w-8 h-8 rounded-full bg-[#261A1C] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Computed Target Preview */}
          <div className="rounded-3xl bg-gradient-to-br from-[#C81D25] via-[#99151C] to-[#5E0B10] border border-[#F0B429]/45 text-white p-4 grid grid-cols-3 gap-2 text-center shadow-md">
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
          <section className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-4 space-y-3">
            <div>
              <label className="text-xs font-semibold text-[#C0ABAE]">Nama Panggilan</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none focus:border-[#C81D25]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['male', 'female'] as Gender[]).map((g) => (
                <button
                  key={g}
                  onClick={() => setForm({ ...form, gender: g })}
                  className={`rounded-xl py-2 text-xs font-bold ${
                    form.gender === g
                      ? 'bg-[#C81D25] text-white'
                      : 'bg-[#261A1C] text-[#C0ABAE]'
                  }`}
                >
                  {g === 'male' ? 'Laki-laki' : 'Perempuan'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Umur</label>
                <input
                  type="number"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: Number(e.target.value) || 20 })}
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Tinggi (cm)</label>
                <input
                  type="number"
                  value={form.heightCm}
                  onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) || 160 })}
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Berat Saat Ini (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  value={form.weightKg}
                  onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) || 60 })}
                  className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-2.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#C0ABAE]">Berat Target (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  value={form.targetWeightKg}
                  onChange={(e) =>
                    setForm({ ...form, targetWeightKg: Number(e.target.value) || 60 })
                  }
                  className="mt-1 w-full rounded-xl bg-[#30220E] border border-[#634818] px-2.5 py-2 text-sm font-semibold text-[#F0B429] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#C0ABAE]">Tujuan Diet</label>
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
                        ? 'bg-[#341619] text-[#F0B429] border border-[#C81D25]/40'
                        : 'bg-[#261A1C] text-[#C0ABAE]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#C0ABAE]">Tingkat Aktivitas</label>
              <select
                value={form.activityLevel}
                onChange={(e) =>
                  setForm({ ...form, activityLevel: e.target.value as ActivityLevel })
                }
                className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none"
              >
                <option value="sedentary">Jarang olahraga / banyak duduk</option>
                <option value="light">Ringan (olahraga 1–3x / minggu)</option>
                <option value="moderate">Sedang (olahraga 3–5x / minggu)</option>
                <option value="active">Aktif (olahraga 6–7x / minggu)</option>
              </select>
            </div>
          </section>

          {/* Optional Gemini Key */}
          <section className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-4 space-y-2">
            <p className="text-xs font-bold text-[#F7F1E8] flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#C81D25]" /> Integrasi Gemini AI (Opsional)
            </p>
            <p className="text-[11px] text-[#C0ABAE] leading-relaxed">
              Kosongkan jika ingin memakai mode lokal/demo. Isi API Key Gemini agar scan foto makanan memakai AI vision asli & chat AI lebih bebas. Key hanya disimpan di HP/browser ini.
            </p>
            <input
              type="password"
              value={form.geminiApiKey}
              onChange={(e) => setForm({ ...form, geminiApiKey: e.target.value })}
              placeholder="AIza..."
              className="w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-xs outline-none focus:border-[#C81D25]"
            />
          </section>

          {/* PWA Install Card */}
          <section className="rounded-3xl bg-[#341619] border border-[#5E3B1E] p-4 text-xs text-[#F5D68E] space-y-2.5">
            <div className="flex gap-2.5">
              <Smartphone className="w-5 h-5 shrink-0 mt-0.5 text-[#22D3EE]" />
              <p className="leading-relaxed">
                {isInstalled ? (
                  <>
                    <strong>Iron Healty sudah terpasang</strong> di perangkat ini. Buka langsung dari layar utama seperti aplikasi native!
                  </>
                ) : (
                  <>
                    <strong>Pasang Iron Healty di HP / Chrome:</strong> Klik tombol di bawah, atau buka menu <strong>⋮</strong> di Chrome → <em>Install Iron Healty</em> / <em>Tambahkan ke layar utama</em>. (Safari iPhone: Bagikan → <em>Add to Home Screen</em>.)
                  </>
                )}
              </p>
            </div>
            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  onInstallApp();
                }}
                className="w-full rounded-2xl bg-[#F0B429] text-[#1A0D0E] py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <Download className="w-4 h-4" />
                {canInstall ? 'Download & Install Iron Healty' : 'Download Aplikasi (Panduan Install)'}
              </button>
            )}
          </section>

          <button
            onClick={() => {
              onRestartOnboarding();
              onClose();
            }}
            className="w-full rounded-2xl bg-[#341619] text-[#F0B429] py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Ulangi Setup Awal (BB, Tinggi & Rencana)
          </button>

          <button
            onClick={() => {
              onResetDemo();
              onClose();
            }}
            className="w-full rounded-2xl bg-[#1E1416] border border-[#3B2529] text-[#FF8A93] py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Data Contoh Awal
          </button>
        </div>

        <div className="p-4 bg-[#1E1416] border-t border-[#3B2529] safe-bottom">
          <button
            onClick={handleSubmit}
            className="w-full rounded-2xl bg-[#C81D25] text-white py-3 text-sm font-bold"
          >
            Simpan Pengaturan
          </button>
        </div>
      </div>
    </div>
  );
}
