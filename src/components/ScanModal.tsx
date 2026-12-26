import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ImagePlus,
  KeyRound,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { FOOD_DATABASE, MEAL_CATEGORY_META } from '../data/foods';
import { MealCategory, MealEntry, ScanResult } from '../types';
import {
  analyzeFoodPhotoWithGemini,
  buildFoodScanResultFromDb,
  checkImageQuality,
  createThumbnailDataUrl,
  resizeUploadedImage,
  sumComponents,
} from '../utils/ai';
import { createId, getCurrentTime } from '../utils/date';

interface ScanModalProps {
  defaultMealType: MealCategory;
  selectedDate: string;
  geminiApiKey: string;
  onSaveApiKey: (apiKey: string) => void;
  onClose: () => void;
  onSaveMeal: (entry: MealEntry) => void;
}

const PORTION_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function ScanModal({
  defaultMealType,
  selectedDate,
  geminiApiKey,
  onSaveApiKey,
  onClose,
  onSaveMeal,
}: ScanModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraStatus, setCameraStatus] = useState<'loading' | 'active' | 'unavailable'>('loading');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoWarning, setPhotoWarning] = useState<string | null>(null);
  const [userHint, setUserHint] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [portion, setPortion] = useState(1);
  const [mealType, setMealType] = useState<MealCategory>(defaultMealType);

  // Manual search picker when no API key is connected
  const [needsKeyChoice, setNeedsKeyChoice] = useState(false);
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [keyDraft, setKeyDraft] = useState(geminiApiKey);
  const [manualQuery, setManualQuery] = useState('');

  const hasApiKey = Boolean(geminiApiKey.trim());

  const filteredFoods = useMemo(() => {
    const q = manualQuery.trim().toLowerCase();
    if (!q) return FOOD_DATABASE.slice(0, 12);
    return FOOD_DATABASE.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.tags.some((t) => t.toLowerCase().includes(q)) ||
        f.category.toLowerCase().includes(q)
    );
  }, [manualQuery]);

  async function startCamera() {
    setCameraStatus('loading');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('unavailable');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraStatus('active');
    } catch {
      setCameraStatus('unavailable');
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  useEffect(() => {
    void startCamera();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function inspectQuality(dataUrl: string) {
    const q = await checkImageQuality(dataUrl);
    if (q.isTooDark) {
      setPhotoWarning('Foto terlihat agak gelap — hasil scan bisa kurang akurat. Coba dekatkan ke cahaya.');
    } else if (q.isTooBright) {
      setPhotoWarning('Foto terlalu terang/silau — hindari pantulan lampu langsung pada makanan.');
    } else {
      setPhotoWarning(null);
    }
  }

  async function analyzeWithVision(dataUrl: string, activeKey?: string, customHint?: string) {
    const keyToUse = (activeKey ?? geminiApiKey).trim();
    if (!keyToUse) {
      setNeedsKeyChoice(true);
      return;
    }

    setNeedsKeyChoice(false);
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const aiResult = await analyzeFoodPhotoWithGemini(
        dataUrl,
        keyToUse,
        customHint ?? userHint
      );
      setResult(aiResult);
      setPortion(1);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungi AI Vision. Periksa koneksi internet atau API Key.'
      );
      setNeedsKeyChoice(true);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleCaptureFromCamera() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      fileInputRef.current?.click();
      return;
    }

    // Crop centered square region matching the viewfinder frame for cleaner AI detection
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const side = Math.min(vw, vh);
    const sx = Math.round((vw - side) / 2);
    const sy = Math.round((vh - side) / 2);

    const outSize = Math.min(1080, side);
    const canvas = document.createElement('canvas');
    canvas.width = outSize;
    canvas.height = outSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, sx, sy, side, side, 0, 0, outSize, outSize);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setPhotoDataUrl(dataUrl);
    stopCamera();
    await inspectQuality(dataUrl);

    if (hasApiKey) {
      void analyzeWithVision(dataUrl);
    } else {
      setNeedsKeyChoice(true);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const dataUrl = await resizeUploadedImage(file, 1280);
      setPhotoDataUrl(dataUrl);
      stopCamera();
      await inspectQuality(dataUrl);

      if (hasApiKey) {
        void analyzeWithVision(dataUrl);
      } else {
        setNeedsKeyChoice(true);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membaca foto.');
    }
  }

  function handleSaveInlineKey() {
    const trimmed = keyDraft.trim();
    if (!trimmed) return;
    onSaveApiKey(trimmed);
    setShowKeyInput(false);
    setErrorMsg(null);
    if (photoDataUrl) {
      void analyzeWithVision(photoDataUrl, trimmed);
    }
  }

  function handlePickManualFood(foodId: string) {
    setResult(buildFoodScanResultFromDb(foodId));
    setNeedsKeyChoice(false);
    setErrorMsg(null);
    setPortion(1);
  }

  function handleToggleComponent(compId: string) {
    if (!result) return;
    const updatedItems = result.items.map((it) =>
      it.id === compId ? { ...it, selected: !it.selected } : it
    );
    const totals = sumComponents(updatedItems);
    setResult({ ...result, items: updatedItems, ...totals });
  }

  function handleReset() {
    setResult(null);
    setPhotoDataUrl(null);
    setPhotoWarning(null);
    setErrorMsg(null);
    setNeedsKeyChoice(false);
    setPortion(1);
    setManualQuery('');
    void startCamera();
  }

  async function handleSaveResult() {
    if (!result || !result.isFood) return;
    const scaledCalories = Math.round(result.calories * portion);
    if (scaledCalories <= 0) return;

    const thumb = photoDataUrl ? await createThumbnailDataUrl(photoDataUrl, 240) : undefined;
    const selectedNames = result.items
      .filter((i) => i.selected)
      .map((i) => `${i.name} (${Math.round(i.grams * portion)}g)`)
      .join(', ');

    onSaveMeal({
      id: createId('scan'),
      date: selectedDate,
      mealType,
      name: result.name,
      servingLabel:
        portion !== 1 ? `${portion}× ${result.servingLabel}` : result.servingLabel,
      portion,
      time: getCurrentTime(),
      emoji: result.emoji,
      source: 'camera',
      photoDataUrl: thumb && thumb.length < 180000 ? thumb : undefined,
      aiNotes: selectedNames
        ? `${result.recommendation} • Komponen: ${selectedNames}`
        : result.recommendation,
      calories: scaledCalories,
      protein: Number((result.protein * portion).toFixed(1)),
      carbs: Number((result.carbs * portion).toFixed(1)),
      fat: Number((result.fat * portion).toFixed(1)),
      fiber: Number((result.fiber * portion).toFixed(1)),
      sugar: Number((result.sugar * portion).toFixed(1)),
      sodium: Math.round(result.sodium * portion),
    });
    onClose();
  }

  const displayedCalories = result ? Math.round(result.calories * portion) : 0;
  const displayedProtein = result ? (result.protein * portion).toFixed(1) : '0';
  const displayedCarbs = result ? (result.carbs * portion).toFixed(1) : '0';
  const displayedFat = result ? (result.fat * portion).toFixed(1) : '0';

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0708] text-white flex justify-center animate-fade-in">
      <div className="w-full max-w-[440px] h-[100dvh] flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-3 safe-top bg-black/45">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#22D3EE]" /> Scan Kalori Makanan
            </h2>
            <p className="text-[11px] text-white/75 truncate">
              {hasApiKey
                ? 'AI Vision Gemini Aktif — deteksi piring otomatis'
                : 'Belum pakai AI Vision — bisa pasang API key gratis'}
            </p>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Tutup kamera"
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />

        {/* STAGE 1: Result Sheet */}
        {result ? (
          <div className="flex-1 overflow-y-auto bg-[#261A1C] text-[#F7F1E8] rounded-t-3xl p-5 space-y-4 safe-bottom animate-slide-up">
            {!result.isFood ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-[#30220E] text-[#F5C542] mx-auto flex items-center justify-center text-3xl">
                  ❓
                </div>
                <h3 className="text-lg font-extrabold">Makanan Tidak Terdeteksi</h3>
                <p className="text-xs text-[#C0ABAE] leading-relaxed max-w-[290px] mx-auto">
                  {result.summary} {result.warning}
                </p>
                <div className="flex gap-2 pt-3">
                  <button
                    onClick={handleReset}
                    className="flex-1 rounded-2xl bg-[#C81D25] text-white py-3 text-sm font-bold flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4" /> Foto Ulang
                  </button>
                  <button
                    onClick={() => {
                      setResult(null);
                      setNeedsKeyChoice(true);
                    }}
                    className="flex-1 rounded-2xl bg-[#1E1416] border border-[#3B2529] text-[#F7F1E8] py-3 text-sm font-bold"
                  >
                    Pilih Manual
                  </button>
                </div>
              </div>
            ) : (
              <>
                {errorMsg && (
                  <div className="rounded-2xl bg-[#381418] border border-[#6E242C] p-3 text-xs text-[#FF9AA2] flex gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {result.warning && (
                  <div className="rounded-2xl bg-[#30220E] border border-[#634818] p-3 text-xs text-[#F0B429] flex gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{result.warning}</span>
                  </div>
                )}

                {/* Title & Photo */}
                <div className="flex items-start gap-3">
                  {photoDataUrl ? (
                    <img
                      src={photoDataUrl}
                      alt={result.name}
                      className="w-16 h-16 rounded-2xl object-cover border border-[#3B2529] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-[#1E1416] border border-[#3B2529] flex items-center justify-center text-3xl shrink-0">
                      {result.emoji}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#341619] text-[#F0B429] px-2 py-0.5 text-[10px] font-bold">
                      <Sparkles className="w-3 h-3" />
                      {result.mode === 'gemini'
                        ? `Gemini Vision · Keyakinan ${result.confidence}%`
                        : 'Database Makanan Indonesia'}
                    </span>
                    <input
                      value={result.name}
                      onChange={(e) => setResult({ ...result, name: e.target.value })}
                      className="mt-1 w-full bg-transparent text-lg font-extrabold text-[#F7F1E8] outline-none border-b border-transparent focus:border-[#C81D25]"
                    />
                    <p className="text-xs text-[#C0ABAE]">{result.servingLabel}</p>
                  </div>
                </div>

                {/* Totals */}
                <div className="grid grid-cols-4 gap-2">
                  <div className="rounded-2xl p-2.5 text-center bg-[#C81D25] text-white">
                    <p className="text-[10px] font-semibold text-white/80">Kalori</p>
                    <p className="text-base font-extrabold">{displayedCalories}</p>
                    <p className="text-[10px] text-white/75">kkal</p>
                  </div>
                  <div className="rounded-2xl p-2.5 text-center bg-[#1E1416] border border-[#3B2529]">
                    <p className="text-[10px] font-semibold text-[#C0ABAE]">Protein</p>
                    <p className="text-base font-extrabold">{displayedProtein}</p>
                    <p className="text-[10px] text-[#9F8B8E]">g</p>
                  </div>
                  <div className="rounded-2xl p-2.5 text-center bg-[#1E1416] border border-[#3B2529]">
                    <p className="text-[10px] font-semibold text-[#C0ABAE]">Karbo</p>
                    <p className="text-base font-extrabold">{displayedCarbs}</p>
                    <p className="text-[10px] text-[#9F8B8E]">g</p>
                  </div>
                  <div className="rounded-2xl p-2.5 text-center bg-[#1E1416] border border-[#3B2529]">
                    <p className="text-[10px] font-semibold text-[#C0ABAE]">Lemak</p>
                    <p className="text-base font-extrabold">{displayedFat}</p>
                    <p className="text-[10px] text-[#9F8B8E]">g</p>
                  </div>
                </div>

                {/* Portion multiplier */}
                <div className="rounded-2xl bg-[#1E1416] border border-[#3B2529] p-3 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-[#E2D4D1]">Sesuaikan Porsi Aktual</span>
                    <span className="font-extrabold text-[#C81D25]">{portion}×</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {PORTION_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setPortion(opt)}
                        className={`rounded-xl py-1.5 text-[11px] font-bold transition ${
                          portion === opt
                            ? 'bg-[#C81D25] text-white'
                            : 'bg-[#261A1C] text-[#C0ABAE]'
                        }`}
                      >
                        {opt}×
                      </button>
                    ))}
                  </div>
                </div>

                {/* Per-component Breakdown */}
                {result.items.length > 0 && (
                  <div className="rounded-2xl bg-[#1E1416] border border-[#3B2529] p-3.5 space-y-2">
                    <p className="text-xs font-bold text-[#F7F1E8]">
                      Rincian Isi Piring (centang yang dimakan)
                    </p>
                    <ul className="space-y-1.5">
                      {result.items.map((comp) => (
                        <li key={comp.id}>
                          <button
                            type="button"
                            onClick={() => handleToggleComponent(comp.id)}
                            className={`w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs border transition ${
                              comp.selected
                                ? 'bg-[#221618] border-[#5E3B1E] text-[#F7F1E8]'
                                : 'bg-[#211719] border-transparent text-[#9C878A] line-through'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 ${
                                  comp.selected ? 'bg-[#C81D25] text-white' : 'bg-[#3D272B]'
                                }`}
                              >
                                {comp.selected && <Check className="w-3 h-3" />}
                              </span>
                              <span className="truncate font-semibold">
                                {comp.name}{' '}
                                <span className="font-normal text-[#C0ABAE]">
                                  ~{Math.round(comp.grams * portion)}g
                                </span>
                              </span>
                            </span>
                            <span className="font-bold shrink-0 ml-2">
                              {Math.round(comp.calories * portion)} kkal
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Re-analyze with Hint (Gemini mode) */}
                {photoDataUrl && hasApiKey && (
                  <div className="rounded-2xl bg-[#1E1416] border border-[#3B2529] p-3 space-y-2">
                    <p className="text-[11px] font-bold text-[#C0ABAE]">
                      Hasil kurang pas? Beri petunjuk lalu analisis ulang:
                    </p>
                    <div className="flex gap-2">
                      <input
                        value={userHint}
                        onChange={(e) => setUserHint(e.target.value)}
                        placeholder="Mis. ayam bakar dada tanpa kulit, nasi 1/2"
                        className="flex-1 rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-xs outline-none focus:border-[#C81D25]"
                      />
                      <button
                        type="button"
                        onClick={() => void analyzeWithVision(photoDataUrl, geminiApiKey, userHint)}
                        disabled={analyzing}
                        className="rounded-xl bg-[#C81D25] text-white px-3 text-xs font-bold shrink-0"
                      >
                        Ulang
                      </button>
                    </div>
                  </div>
                )}

                {/* AI Evaluation */}
                <div className="rounded-2xl bg-[#1E1416] border border-[#3B2529] p-3.5 space-y-2">
                  <p className="text-xs font-bold text-[#F0B429] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Evaluasi Gizi
                  </p>
                  {result.excesses.map((ex, i) => (
                    <p
                      key={i}
                      className="text-xs text-[#F5C542] bg-[#30220E] rounded-xl px-2.5 py-1.5"
                    >
                      ↑ {ex}
                    </p>
                  ))}
                  {result.deficiencies.map((df, i) => (
                    <p
                      key={i}
                      className="text-xs text-[#38BDF8] bg-[#102833] rounded-xl px-2.5 py-1.5"
                    >
                      ↓ {df}
                    </p>
                  ))}
                  <p className="text-xs text-[#E2D4D1] leading-relaxed">
                    <strong>Saran:</strong> {result.recommendation}
                  </p>
                </div>

                {/* Meal slot */}
                <div>
                  <p className="text-xs font-bold text-[#C0ABAE] mb-2">Simpan ke waktu makan:</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['sarapan', 'siang', 'malam', 'camilan'] as MealCategory[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setMealType(cat)}
                        className={`rounded-xl py-2 text-[11px] font-bold transition ${
                          mealType === cat
                            ? 'bg-[#C81D25] text-white'
                            : 'bg-[#1E1416] border border-[#3B2529] text-[#C0ABAE]'
                        }`}
                      >
                        {MEAL_CATEGORY_META[cat].emoji}{' '}
                        {MEAL_CATEGORY_META[cat].label.split(' ').pop()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex-1 rounded-2xl bg-[#1E1416] border border-[#3B2529] py-3 text-sm font-bold flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4" /> Foto Ulang
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveResult()}
                    disabled={displayedCalories <= 0}
                    className="flex-[2] rounded-2xl bg-[#C81D25] disabled:opacity-40 text-white py-3 text-sm font-bold flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> Simpan ({displayedCalories} kkal)
                  </button>
                </div>
              </>
            )}
          </div>
        ) : needsKeyChoice ? (
          /* STAGE 2: Honest Choice Sheet (no API key or API failed) */
          <div className="flex-1 overflow-y-auto bg-[#261A1C] text-[#F7F1E8] rounded-t-3xl p-4 space-y-3.5 safe-bottom animate-slide-up">
            {photoDataUrl && (
              <div className="flex items-center gap-3 rounded-2xl bg-[#1E1416] border border-[#3B2529] p-2.5">
                <img
                  src={photoDataUrl}
                  alt="Foto makanan"
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-[#F7F1E8]">Foto berhasil diambil</p>
                  <p className="text-[11px] text-[#C0ABAE] leading-snug mt-0.5">
                    {errorMsg
                      ? 'AI Vision sedang gagal merespons. Coba ulang atau pilih makanan yang sesuai di bawah.'
                      : 'Aktifkan Gemini AI Vision agar foto bisa dikenali otomatis & akurat — atau pilih makananmu di bawah.'}
                  </p>
                </div>
              </div>
            )}

            {photoWarning && (
              <div className="rounded-2xl bg-[#30220E] border border-[#634818] p-2.5 text-[11px] text-[#F0B429] flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{photoWarning}</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-2xl bg-[#381418] border border-[#6E242C] p-2.5 text-xs text-[#FF9AA2] flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Inline Gemini API Key Setup */}
            <div className="rounded-2xl bg-gradient-to-br from-[#2E1417] to-[#221618] border border-[#5E3B1E] p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-[#F0B429] flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" /> Aktifkan Scan AI Vision Otomatis
                  </p>
                  <p className="text-[11px] text-[#E2D4D1] mt-0.5 leading-snug">
                    Tanpa API Key, browser tidak bisa menebak foto secara akurat. Masukkan Gemini API Key (bisa dibuat gratis di Google AI Studio).
                  </p>
                </div>
              </div>
              {!showKeyInput && !hasApiKey ? (
                <button
                  type="button"
                  onClick={() => setShowKeyInput(true)}
                  className="w-full rounded-xl bg-[#C81D25] text-white py-2 text-xs font-bold"
                >
                  Masukkan Gemini API Key
                </button>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    placeholder="Tempel API Key (AIza...)"
                    className="flex-1 rounded-xl bg-[#1E1416] border border-[#5E3B1E] px-3 py-2 text-xs outline-none focus:border-[#C81D25]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveInlineKey}
                    disabled={!keyDraft.trim()}
                    className="rounded-xl bg-[#C81D25] disabled:opacity-40 text-white px-3.5 text-xs font-bold shrink-0"
                  >
                    Scan
                  </button>
                </div>
              )}
            </div>

            {/* Instant Searchable Indonesian Food Picker */}
            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#F7F1E8]">
                Atau pilih makanan yang sesuai fotomu:
              </p>
              <div className="relative">
                <Search className="w-4 h-4 text-[#9F8B8E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="Cari nasi, ayam bakar, telur, soto, apel..."
                  className="w-full rounded-2xl bg-[#1E1416] border border-[#3B2529] pl-9 pr-3 py-2.5 text-xs outline-none focus:border-[#C81D25]"
                />
              </div>
              <ul className="space-y-1.5 max-h-[240px] overflow-y-auto pr-0.5">
                {filteredFoods.map((food) => (
                  <li key={food.id}>
                    <button
                      type="button"
                      onClick={() => handlePickManualFood(food.id)}
                      className="w-full flex items-center justify-between rounded-2xl bg-[#1E1416] border border-[#3B2529] px-3 py-2.5 text-left active:scale-[0.99] transition"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl">{food.emoji}</span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-[#F7F1E8] truncate">
                            {food.name}
                          </span>
                          <span className="block text-[10px] text-[#C0ABAE]">
                            {food.servingLabel} · P {food.protein}g
                          </span>
                        </span>
                      </span>
                      <span className="text-xs font-extrabold text-[#C81D25] shrink-0 ml-2">
                        {food.calories} kkal
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="w-full rounded-2xl bg-[#1E1416] border border-[#3B2529] py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Foto Ulang
            </button>
          </div>
        ) : (
          /* STAGE 0: Live Camera Viewfinder */
          <div className="flex-1 flex flex-col overflow-y-auto">
            <div className="relative mx-4 mt-2 rounded-3xl overflow-hidden bg-[#1E1416] aspect-square border border-white/10 flex items-center justify-center">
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
                    <Camera className="w-7 h-7 text-[#22D3EE]" />
                  </div>
                  <p className="text-sm font-bold">
                    {cameraStatus === 'loading'
                      ? 'Membuka kamera HP...'
                      : 'Kamera langsung tidak tersedia'}
                  </p>
                  <p className="text-xs text-white/65 leading-relaxed">
                    Tekan tombol <strong>Foto / Galeri</strong> di bawah untuk memotret atau memilih foto makanan dari HP.
                  </p>
                </div>
              )}

              {/* Scan Frame */}
              <div className="pointer-events-none absolute inset-6 rounded-2xl border border-[#22D3EE]/50">
                <span className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-[#22D3EE] rounded-tl-xl" />
                <span className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-[#22D3EE] rounded-tr-xl" />
                <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-[#22D3EE] rounded-bl-xl" />
                <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-[#22D3EE] rounded-br-xl" />
                {analyzing && (
                  <div className="absolute left-2 right-2 h-0.5 bg-[#22D3EE] shadow-[0_0_12px_#22D3EE] animate-scan-line" />
                )}
              </div>

              {analyzing && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 p-4 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-[#22D3EE]" />
                  <p className="text-sm font-bold">AI Vision sedang memecah isi piring...</p>
                  <p className="text-xs text-white/75">
                    Menghitung berat, kalori & nutrisi per komponen
                  </p>
                </div>
              )}
            </div>

            {/* Optional Hint before capture */}
            <div className="px-4 mt-3 space-y-2">
              <p className="text-[11px] text-white/70">
                Tips akurat: arahkan makanan ke tengah kotak dengan cahaya cukup terang.
              </p>
              <input
                value={userHint}
                onChange={(e) => setUserHint(e.target.value)}
                placeholder="Catatan opsional (mis. nasi 1/2, ayam bakar dada)"
                className="w-full rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-xs text-white placeholder:text-white/45 outline-none focus:border-[#22D3EE]"
              />
              {!hasApiKey && (
                <div className="rounded-2xl bg-[#2B1819] border border-[#6E3820] px-3 py-2 text-[11px] text-[#FCE7B2] flex items-center justify-between gap-2">
                  <span>Mode tanpa API Key: foto akan dibantu pilih manual (tidak asal tebak).</span>
                  <button
                    type="button"
                    onClick={() => setNeedsKeyChoice(true)}
                    className="shrink-0 font-bold text-[#22D3EE] underline"
                  >
                    Isi Key
                  </button>
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="mt-auto px-5 py-5 safe-bottom flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center gap-1 text-[11px] text-white/85"
              >
                <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
                  <ImagePlus className="w-5 h-5" />
                </span>
                Foto / Galeri
              </button>

              <button
                type="button"
                onClick={() => void handleCaptureFromCamera()}
                disabled={analyzing}
                aria-label="Ambil foto dan scan"
                className="w-20 h-20 rounded-full bg-[#F0B429] p-1.5 shadow-[0_0_24px_rgba(34,211,238,0.45)] active:scale-95 transition disabled:opacity-60"
              >
                <span className="w-full h-full rounded-full bg-gradient-to-br from-[#D61F26] to-[#8F1119] flex items-center justify-center">
                  <Camera className="w-8 h-8 text-white" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setNeedsKeyChoice(true)}
                className="flex flex-col items-center gap-1 text-[11px] text-white/85"
              >
                <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
                  <Search className="w-5 h-5 text-[#22D3EE]" />
                </span>
                Pilih Menu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
