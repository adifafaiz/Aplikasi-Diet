import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { FOOD_DATABASE, MEAL_CATEGORY_META } from '../data/foods';
import { MealCategory, MealEntry, ScanResult } from '../types';
import { analyzeFoodPhotoWithGemini, buildSimulatedScanResult } from '../utils/ai';
import { createId, getCurrentTime } from '../utils/date';

interface ScanModalProps {
  defaultMealType: MealCategory;
  selectedDate: string;
  geminiApiKey: string;
  onClose: () => void;
  onSaveMeal: (entry: MealEntry) => void;
}

const DEMO_FOOD_IDS = [
  'nasi-goreng',
  'dada-ayam-bakar',
  'gado-gado',
  'soto-ayam',
  'mie-goreng-instan',
  'kopi-susu-gula-aren',
];

export function ScanModal({
  defaultMealType,
  selectedDate,
  geminiApiKey,
  onClose,
  onSaveMeal,
}: ScanModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraStatus, setCameraStatus] = useState<'loading' | 'active' | 'unavailable'>('loading');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [mealType, setMealType] = useState<MealCategory>(defaultMealType);
  const [demoFoodId, setDemoFoodId] = useState('nasi-goreng');

  useEffect(() => {
    let mounted = true;
    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (mounted) setCameraStatus('unavailable');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraStatus('active');
      } catch {
        if (mounted) setCameraStatus('unavailable');
      }
    }

    startCamera();
    return () => {
      mounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  async function runAnalysis(dataUrl: string | null, selectedDemoId?: string) {
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      if (dataUrl && geminiApiKey.trim()) {
        const aiResult = await analyzeFoodPhotoWithGemini(dataUrl, geminiApiKey);
        setResult(aiResult);
      } else {
        await new Promise((r) => setTimeout(r, 950));
        setResult(buildSimulatedScanResult(selectedDemoId || demoFoodId));
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message} Menampilkan estimasi mode lokal agar tetap bisa dicoba.`
          : 'Gagal menganalisis foto.'
      );
      setResult(buildSimulatedScanResult(selectedDemoId || demoFoodId));
    } finally {
      setAnalyzing(false);
    }
  }

  function handleCaptureFromCamera() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      void runAnalysis(null);
      return;
    }
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 800 / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      setPhotoDataUrl(dataUrl);
      stopCamera();
      void runAnalysis(dataUrl);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setPhotoDataUrl(dataUrl);
      stopCamera();
      void runAnalysis(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  function handleDemoScan(foodId: string) {
    setDemoFoodId(foodId);
    void runAnalysis(photoDataUrl, foodId);
  }

  function handleReset() {
    setResult(null);
    setPhotoDataUrl(null);
    setErrorMsg(null);
  }

  function handleSaveResult() {
    if (!result) return;
    onSaveMeal({
      id: createId('scan'),
      date: selectedDate,
      mealType,
      name: result.name,
      servingLabel: result.servingLabel,
      portion: 1,
      time: getCurrentTime(),
      emoji: result.emoji,
      source: 'camera',
      photoDataUrl: photoDataUrl && photoDataUrl.length < 220000 ? photoDataUrl : undefined,
      aiNotes: result.recommendation,
      calories: result.calories,
      protein: result.protein,
      carbs: result.carbs,
      fat: result.fat,
      fiber: result.fiber,
      sugar: result.sugar,
      sodium: result.sodium,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0d1611] text-white flex justify-center animate-fade-in">
      <div className="w-full max-w-[440px] h-[100dvh] flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-3 safe-top bg-black/40">
          <div>
            <h2 className="text-base font-extrabold flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#5ce09e]" /> Scan Kalori Makanan
            </h2>
            <p className="text-[11px] text-white/70">
              {geminiApiKey.trim()
                ? 'Mode AI Vision Gemini Aktif'
                : 'Mode Lokal/Demo (bisa aktifkan Gemini API di Profil)'}
            </p>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Tutup kamera"
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera / Preview / Result */}
        {!result ? (
          <div className="flex-1 flex flex-col overflow-y-auto">
            {/* Viewfinder */}
            <div className="relative mx-4 mt-2 rounded-3xl overflow-hidden bg-[#17241c] aspect-[4/4.2] border border-white/10 flex items-center justify-center">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="Preview makanan"
                  className="w-full h-full object-cover"
                />
              ) : cameraStatus === 'active' ? (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-6 text-center space-y-2">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 mx-auto flex items-center justify-center">
                    <Camera className="w-7 h-7 text-[#5ce09e]" />
                  </div>
                  <p className="text-sm font-bold">
                    {cameraStatus === 'loading'
                      ? 'Membuka kamera HP...'
                      : 'Kamera langsung tidak tersedia'}
                  </p>
                  <p className="text-xs text-white/65 leading-relaxed">
                    Kamu tetap bisa unggah/ambil foto dari tombol Galeri, atau pilih simulasi makanan di bawah.
                  </p>
                </div>
              )}

              {/* Scan Frame */}
              <div className="pointer-events-none absolute inset-7 rounded-2xl border-2 border-[#5ce09e]/70">
                <span className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-[#5ce09e] rounded-tl-xl" />
                <span className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-[#5ce09e] rounded-tr-xl" />
                <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-[#5ce09e] rounded-bl-xl" />
                <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-[#5ce09e] rounded-br-xl" />
                {analyzing && (
                  <div className="absolute left-2 right-2 h-0.5 bg-[#5ce09e] shadow-[0_0_12px_#5ce09e] animate-scan-line" />
                )}
              </div>

              {analyzing && (
                <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-8 h-8 animate-spin text-[#5ce09e]" />
                  <p className="text-sm font-bold">AI sedang menghitung kalori...</p>
                  <p className="text-xs text-white/75">Mendeteksi porsi & keseimbangan gizi</p>
                </div>
              )}
            </div>

            {/* Demo Quick Selector */}
            {!geminiApiKey.trim() && (
              <div className="px-4 mt-4">
                <p className="text-[11px] font-semibold text-white/70 mb-2 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#5ce09e]" />
                  Pilih Cepat Simulasi Scan (tanpa API key):
                </p>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {DEMO_FOOD_IDS.map((id) => {
                    const food = FOOD_DATABASE.find((f) => f.id === id);
                    if (!food) return null;
                    return (
                      <button
                        key={id}
                        onClick={() => handleDemoScan(id)}
                        disabled={analyzing}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                          demoFoodId === id
                            ? 'bg-[#1f8a5b] border-[#5ce09e] text-white'
                            : 'bg-white/10 border-white/15 text-white/85'
                        }`}
                      >
                        {food.emoji} {food.name.split(' ').slice(0, 2).join(' ')}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Capture Controls */}
            <div className="mt-auto px-5 py-5 safe-bottom flex items-center justify-between gap-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center gap-1 text-[11px] text-white/85"
              >
                <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
                  <ImagePlus className="w-5 h-5" />
                </span>
                Foto / Galeri
              </button>

              <button
                onClick={handleCaptureFromCamera}
                disabled={analyzing}
                aria-label="Ambil foto dan scan"
                className="w-20 h-20 rounded-full bg-white p-1.5 shadow-lg active:scale-95 transition disabled:opacity-60"
              >
                <span className="w-full h-full rounded-full bg-[#1f8a5b] flex items-center justify-center">
                  <Camera className="w-8 h-8 text-white" />
                </span>
              </button>

              <button
                onClick={() => void runAnalysis(photoDataUrl)}
                disabled={analyzing}
                className="flex flex-col items-center gap-1 text-[11px] text-white/85"
              >
                <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-[#5ce09e]" />
                </span>
                Tes Scan
              </button>
            </div>
          </div>
        ) : (
          /* Result Sheet */
          <div className="flex-1 overflow-y-auto bg-[#f4f7f3] text-[#15221b] rounded-t-3xl p-5 space-y-4 safe-bottom animate-slide-up">
            {errorMsg && (
              <div className="rounded-2xl bg-[#fdf0e7] border border-[#f2ceb6] p-3 text-xs text-[#9e471a] flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex items-start gap-3">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt={result.name}
                  className="w-16 h-16 rounded-2xl object-cover border border-[#e2e8e0] shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-white border border-[#e2e8e0] flex items-center justify-center text-3xl shrink-0">
                  {result.emoji}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f4ec] text-[#166a45] px-2 py-0.5 text-[10px] font-bold">
                  <Sparkles className="w-3 h-3" />
                  {result.mode === 'gemini' ? 'Gemini Vision' : 'Simulasi Lokal'} · Akurasi {result.confidence}%
                </span>
                <input
                  value={result.name}
                  onChange={(e) => setResult({ ...result, name: e.target.value })}
                  className="mt-1 w-full bg-transparent text-lg font-extrabold text-[#15221b] outline-none border-b border-transparent focus:border-[#1f8a5b]"
                />
                <p className="text-xs text-[#5b6d62]">{result.servingLabel}</p>
              </div>
            </div>

            {/* Editable Calories & Macros */}
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { key: 'calories', label: 'Kalori', unit: 'kkal', bg: 'bg-[#1f8a5b] text-white' },
                  { key: 'protein', label: 'Protein', unit: 'g', bg: 'bg-white border border-[#e2e8e0]' },
                  { key: 'carbs', label: 'Karbo', unit: 'g', bg: 'bg-white border border-[#e2e8e0]' },
                  { key: 'fat', label: 'Lemak', unit: 'g', bg: 'bg-white border border-[#e2e8e0]' },
                ] as const
              ).map((item) => (
                <div key={item.key} className={`rounded-2xl p-2.5 text-center ${item.bg}`}>
                  <p className={`text-[10px] font-semibold ${item.key === 'calories' ? 'text-white/80' : 'text-[#5b6d62]'}`}>
                    {item.label}
                  </p>
                  <input
                    type="number"
                    value={result[item.key]}
                    onChange={(e) =>
                      setResult({ ...result, [item.key]: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full text-center bg-transparent text-base font-extrabold outline-none"
                  />
                  <p className={`text-[10px] ${item.key === 'calories' ? 'text-white/75' : 'text-[#7c8c82]'}`}>
                    {item.unit}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-white border border-[#e2e8e0] py-2">
                <span className="text-[#5b6d62]">Serat</span>
                <p className="font-bold">{result.fiber}g</p>
              </div>
              <div className="rounded-xl bg-white border border-[#e2e8e0] py-2">
                <span className="text-[#5b6d62]">Gula</span>
                <p className="font-bold">{result.sugar}g</p>
              </div>
              <div className="rounded-xl bg-white border border-[#e2e8e0] py-2">
                <span className="text-[#5b6d62]">Natrium</span>
                <p className="font-bold">{result.sodium}mg</p>
              </div>
            </div>

            {/* AI Feedback */}
            <div className="rounded-2xl bg-white border border-[#e2e8e0] p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-[#166a45] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Evaluasi AI
              </p>
              {result.excesses.length > 0 && (
                <div className="space-y-1">
                  {result.excesses.map((ex, i) => (
                    <p key={i} className="text-xs text-[#b5551e] bg-[#fdf0e7] rounded-xl px-2.5 py-1.5">
                      ↑ {ex}
                    </p>
                  ))}
                </div>
              )}
              {result.deficiencies.length > 0 && (
                <div className="space-y-1">
                  {result.deficiencies.map((df, i) => (
                    <p key={i} className="text-xs text-[#1d6699] bg-[#e6f2fa] rounded-xl px-2.5 py-1.5">
                      ↓ {df}
                    </p>
                  ))}
                </div>
              )}
              <p className="text-xs text-[#3b5144] leading-relaxed">
                <strong>Saran:</strong> {result.recommendation}
              </p>
            </div>

            {/* Meal slot selector */}
            <div>
              <p className="text-xs font-bold text-[#5b6d62] mb-2">Simpan ke waktu makan:</p>
              <div className="grid grid-cols-4 gap-1.5">
                {(['sarapan', 'siang', 'malam', 'camilan'] as MealCategory[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setMealType(cat)}
                    className={`rounded-xl py-2 text-[11px] font-bold transition ${
                      mealType === cat
                        ? 'bg-[#1f8a5b] text-white'
                        : 'bg-white border border-[#e2e8e0] text-[#5b6d62]'
                    }`}
                  >
                    {MEAL_CATEGORY_META[cat].emoji} {MEAL_CATEGORY_META[cat].label.split(' ').pop()}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={handleReset}
                className="flex-1 rounded-2xl bg-white border border-[#e2e8e0] py-3 text-sm font-bold flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" /> Ulang
              </button>
              <button
                onClick={handleSaveResult}
                className="flex-[2] rounded-2xl bg-[#1f8a5b] text-white py-3 text-sm font-bold flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" /> Simpan ke Catatan
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
