import { useMemo, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { FOOD_DATABASE, MEAL_CATEGORY_META } from '../data/foods';
import { FoodItem, MealCategory, MealEntry, NutritionTargets } from '../types';
import { createId, formatDateID, getCurrentTime, shiftDate } from '../utils/date';
import { sumNutrition } from '../utils/nutrition';

interface MealsViewProps {
  selectedDate: string;
  todayKey: string;
  meals: MealEntry[];
  targets: NutritionTargets;
  onChangeDate: (dateKey: string) => void;
  onAddMeal: (entry: MealEntry) => void;
  onDeleteMeal: (id: string) => void;
  onOpenScan: (mealType?: MealCategory) => void;
}

const CATEGORIES: MealCategory[] = ['sarapan', 'siang', 'malam', 'camilan'];

export function MealsView({
  selectedDate,
  todayKey,
  meals,
  targets,
  onChangeDate,
  onAddMeal,
  onDeleteMeal,
  onOpenScan,
}: MealsViewProps) {
  const [addModalMealType, setAddModalMealType] = useState<MealCategory | null>(null);
  const [query, setQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [portion, setPortion] = useState(1);
  const [customMode, setCustomMode] = useState(false);
  const [customForm, setCustomForm] = useState({
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    fiber: '',
  });

  const dayMeals = useMemo(
    () => meals.filter((m) => m.date === selectedDate),
    [meals, selectedDate]
  );
  const totals = useMemo(() => sumNutrition(dayMeals), [dayMeals]);

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FOOD_DATABASE;
    return FOOD_DATABASE.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.tags.some((t) => t.toLowerCase().includes(q)) ||
        f.category.toLowerCase().includes(q)
    );
  }, [query]);

  function openAddModal(type: MealCategory) {
    setAddModalMealType(type);
    setSelectedFood(null);
    setPortion(1);
    setQuery('');
    setCustomMode(false);
  }

  function handleSaveFood() {
    if (!addModalMealType || !selectedFood) return;
    onAddMeal({
      id: createId('meal'),
      date: selectedDate,
      mealType: addModalMealType,
      name: selectedFood.name,
      servingLabel: selectedFood.servingLabel,
      portion,
      time: getCurrentTime(),
      emoji: selectedFood.emoji,
      source: 'manual',
      calories: Math.round(selectedFood.calories * portion),
      protein: Number((selectedFood.protein * portion).toFixed(1)),
      carbs: Number((selectedFood.carbs * portion).toFixed(1)),
      fat: Number((selectedFood.fat * portion).toFixed(1)),
      fiber: Number((selectedFood.fiber * portion).toFixed(1)),
      sugar: Number((selectedFood.sugar * portion).toFixed(1)),
      sodium: Math.round(selectedFood.sodium * portion),
    });
    setAddModalMealType(null);
    setSelectedFood(null);
  }

  function handleSaveCustom() {
    if (!addModalMealType || !customForm.name.trim()) return;
    onAddMeal({
      id: createId('meal'),
      date: selectedDate,
      mealType: addModalMealType,
      name: customForm.name.trim(),
      servingLabel: '1 porsi kustom',
      portion: 1,
      time: getCurrentTime(),
      emoji: '🍽️',
      source: 'manual',
      calories: Math.max(0, Number(customForm.calories) || 0),
      protein: Math.max(0, Number(customForm.protein) || 0),
      carbs: Math.max(0, Number(customForm.carbs) || 0),
      fat: Math.max(0, Number(customForm.fat) || 0),
      fiber: Math.max(0, Number(customForm.fiber) || 0),
      sugar: 4,
      sodium: 300,
    });
    setCustomForm({ name: '', calories: '', protein: '', carbs: '', fat: '', fiber: '' });
    setAddModalMealType(null);
  }

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      {/* Header */}
      <header className="pt-2">
        <h1 className="text-xl font-extrabold tracking-tight text-[#F7F1E8]">
          Jadwal & Catatan Makanan
        </h1>
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#1E1416] border border-[#3B2529] p-1.5 shadow-sm">
          <button
            onClick={() => onChangeDate(shiftDate(selectedDate, -1))}
            aria-label="Hari sebelumnya"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#261A1C] active:scale-90 transition"
          >
            <ChevronLeft className="w-5 h-5 text-[#F7F1E8]" />
          </button>
          <div className="text-center">
            <p className="text-xs font-bold text-[#F7F1E8]">
              {selectedDate === todayKey ? 'Hari Ini' : formatDateID(selectedDate)}
            </p>
            {selectedDate === todayKey && (
              <p className="text-[11px] text-[#C0ABAE] capitalize">{formatDateID(selectedDate)}</p>
            )}
          </div>
          <button
            onClick={() => onChangeDate(shiftDate(selectedDate, 1))}
            aria-label="Hari berikutnya"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#261A1C] active:scale-90 transition"
          >
            <ChevronRight className="w-5 h-5 text-[#F7F1E8]" />
          </button>
        </div>
      </header>

      {/* Daily Summary Strip */}
      <section className="rounded-3xl bg-gradient-to-br from-[#C81D25] via-[#99151C] to-[#5E0B10] border border-[#F0B429]/45 text-white p-4 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-white/80">Total Kalori Masuk</p>
            <p className="text-2xl font-extrabold">
              {Math.round(totals.calories)}{' '}
              <span className="text-sm font-medium text-white/75">/ {targets.calories} kkal</span>
            </p>
          </div>
          <button
            onClick={() => onOpenScan('siang')}
            className="rounded-2xl bg-white/18 hover:bg-white/25 px-3 py-2.5 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
          >
            <Camera className="w-4 h-4" /> Scan
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-white/15 text-center text-[11px]">
          <div>
            <p className="text-white/75">Protein</p>
            <p className="font-bold">{Math.round(totals.protein)}g</p>
          </div>
          <div>
            <p className="text-white/75">Karbo</p>
            <p className="font-bold">{Math.round(totals.carbs)}g</p>
          </div>
          <div>
            <p className="text-white/75">Lemak</p>
            <p className="font-bold">{Math.round(totals.fat)}g</p>
          </div>
          <div>
            <p className="text-white/75">Gula</p>
            <p className="font-bold">{Math.round(totals.sugar)}g</p>
          </div>
        </div>
      </section>

      {/* Meal Sections */}
      {CATEGORIES.map((cat) => {
        const meta = MEAL_CATEGORY_META[cat];
        const items = dayMeals.filter((m) => m.mealType === cat);
        const catCalories = Math.round(items.reduce((s, i) => s + i.calories, 0));

        return (
          <section
            key={cat}
            className="rounded-3xl bg-[#1E1416] border border-[#3B2529] p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">{meta.emoji}</span>
                <div>
                  <h2 className="text-sm font-bold text-[#F7F1E8]">{meta.label}</h2>
                  <p className="text-[11px] text-[#C0ABAE]">
                    Jadwal {meta.time} · {catCalories} kkal
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onOpenScan(cat)}
                  aria-label={`Scan ${meta.label}`}
                  className="w-8 h-8 rounded-xl bg-[#261A1C] text-[#C81D25] flex items-center justify-center active:scale-90 transition"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <button
                  onClick={() => openAddModal(cat)}
                  aria-label={`Tambah ${meta.label}`}
                  className="w-8 h-8 rounded-xl bg-[#C81D25] text-white flex items-center justify-center active:scale-90 transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {items.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {items.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-start justify-between gap-2.5 rounded-2xl bg-[#261A1D] p-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {entry.photoDataUrl ? (
                        <img
                          src={entry.photoDataUrl}
                          alt={entry.name}
                          className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#3B2529]"
                        />
                      ) : (
                        <span className="w-11 h-11 rounded-xl bg-[#1E1416] border border-[#3B2529] flex items-center justify-center text-xl shrink-0">
                          {entry.emoji}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F7F1E8] truncate flex items-center gap-1.5">
                          <span className="truncate">{entry.name}</span>
                          {entry.source === 'camera' && (
                            <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#341619] text-[#F0B429] px-1.5 py-0.5 text-[9px] font-bold">
                              <Sparkles className="w-2.5 h-2.5" /> SCAN
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[#C0ABAE]">
                          {entry.portion !== 1 ? `${entry.portion}× ` : ''}
                          {entry.servingLabel} · {entry.time}
                        </p>
                        <p className="text-[11px] font-medium text-[#E2D4D1] mt-0.5">
                          P {entry.protein}g · K {entry.carbs}g · L {entry.fat}g · Serat {entry.fiber}g
                        </p>
                        {entry.aiNotes && (
                          <p className="text-[11px] text-[#F5C542] mt-1 leading-snug">
                            💡 {entry.aiNotes}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-xs font-extrabold text-[#F7F1E8]">
                        {Math.round(entry.calories)} kkal
                      </span>
                      <button
                        onClick={() => onDeleteMeal(entry.id)}
                        aria-label={`Hapus ${entry.name}`}
                        className="p-1 text-[#9B8689] hover:text-[#FF4D5A] transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 rounded-2xl border border-dashed border-[#4A3135] py-3 text-center text-xs text-[#9F8B8E]">
                Belum ada catatan {meta.label.toLowerCase()}
              </p>
            )}
          </section>
        );
      })}

      {/* Add Food Bottom Sheet */}
      {addModalMealType && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center animate-fade-in">
          <div className="w-full max-w-[440px] max-h-[86dvh] bg-[#1E1416] rounded-t-3xl flex flex-col animate-slide-up overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2F1F22]">
              <div>
                <h3 className="text-base font-extrabold text-[#F7F1E8]">
                  Tambah {MEAL_CATEGORY_META[addModalMealType].label}
                </h3>
                <p className="text-xs text-[#C0ABAE]">
                  Pilih dari daftar makanan Indonesia atau input manual
                </p>
              </div>
              <button
                onClick={() => setAddModalMealType(null)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-full bg-[#261A1C] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!selectedFood ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="flex gap-2">
                  <button
                    onClick={() => setCustomMode(false)}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                      !customMode ? 'bg-[#C81D25] text-white' : 'bg-[#261A1C] text-[#C0ABAE]'
                    }`}
                  >
                    Database Makanan
                  </button>
                  <button
                    onClick={() => setCustomMode(true)}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                      customMode ? 'bg-[#C81D25] text-white' : 'bg-[#261A1C] text-[#C0ABAE]'
                    }`}
                  >
                    Input Manual
                  </button>
                </div>

                {!customMode ? (
                  <>
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#9F8B8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Cari nasi, ayam, tempe, sayur, buah..."
                        className="w-full rounded-2xl bg-[#261A1C] border border-[#3B2529] pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#C81D25]"
                      />
                    </div>
                    <ul className="space-y-2 pb-4">
                      {filteredFoods.map((food) => (
                        <li key={food.id}>
                          <button
                            onClick={() => {
                              setSelectedFood(food);
                              setPortion(1);
                            }}
                            className="w-full flex items-center justify-between rounded-2xl border border-[#2D1D20] p-3 text-left hover:bg-[#261A1D] active:scale-[0.99] transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-2xl">{food.emoji}</span>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#F7F1E8] truncate">
                                  {food.name}
                                </p>
                                <p className="text-[11px] text-[#C0ABAE]">
                                  {food.servingLabel} · P {food.protein}g · Serat {food.fiber}g
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-extrabold text-[#C81D25] shrink-0 ml-2">
                              {food.calories} kkal
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <div className="space-y-3 pb-6">
                    <div>
                      <label className="text-xs font-semibold text-[#C0ABAE]">Nama Makanan</label>
                      <input
                        value={customForm.name}
                        onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })}
                        placeholder="Mis. Lontong Sayur"
                        className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2.5 text-sm outline-none focus:border-[#C81D25]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-xs font-semibold text-[#C0ABAE]">Kalori (kkal)</label>
                        <input
                          type="number"
                          value={customForm.calories}
                          onChange={(e) => setCustomForm({ ...customForm, calories: e.target.value })}
                          placeholder="350"
                          className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none focus:border-[#C81D25]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[#C0ABAE]">Protein (g)</label>
                        <input
                          type="number"
                          value={customForm.protein}
                          onChange={(e) => setCustomForm({ ...customForm, protein: e.target.value })}
                          placeholder="15"
                          className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none focus:border-[#C81D25]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[#C0ABAE]">Karbo (g)</label>
                        <input
                          type="number"
                          value={customForm.carbs}
                          onChange={(e) => setCustomForm({ ...customForm, carbs: e.target.value })}
                          placeholder="45"
                          className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none focus:border-[#C81D25]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[#C0ABAE]">Lemak (g)</label>
                        <input
                          type="number"
                          value={customForm.fat}
                          onChange={(e) => setCustomForm({ ...customForm, fat: e.target.value })}
                          placeholder="10"
                          className="mt-1 w-full rounded-xl bg-[#261A1C] border border-[#3B2529] px-3 py-2 text-sm outline-none focus:border-[#C81D25]"
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleSaveCustom}
                      disabled={!customForm.name.trim()}
                      className="w-full rounded-2xl bg-[#C81D25] disabled:opacity-40 text-white py-3 text-sm font-bold"
                    >
                      Simpan Makanan
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-5 space-y-4 safe-bottom">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{selectedFood.emoji}</span>
                  <div>
                    <h4 className="text-lg font-extrabold text-[#F7F1E8]">{selectedFood.name}</h4>
                    <p className="text-xs text-[#C0ABAE]">{selectedFood.servingLabel}</p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#261A1C] p-4 space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span>Jumlah Porsi</span>
                    <span className="text-[#C81D25]">{portion}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={3}
                    step={0.5}
                    value={portion}
                    onChange={(e) => setPortion(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-[11px] text-[#C0ABAE]">
                    <span>0.5×</span>
                    <span>1×</span>
                    <span>1.5×</span>
                    <span>2×</span>
                    <span>3×</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-2xl bg-[#341619] p-2.5">
                    <p className="text-[11px] text-[#F0B429]">Kalori</p>
                    <p className="text-sm font-extrabold text-[#F7F1E8]">
                      {Math.round(selectedFood.calories * portion)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#261A1C] p-2.5">
                    <p className="text-[11px] text-[#C0ABAE]">Protein</p>
                    <p className="text-sm font-extrabold">
                      {(selectedFood.protein * portion).toFixed(1)}g
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#261A1C] p-2.5">
                    <p className="text-[11px] text-[#C0ABAE]">Karbo</p>
                    <p className="text-sm font-extrabold">
                      {(selectedFood.carbs * portion).toFixed(1)}g
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#261A1C] p-2.5">
                    <p className="text-[11px] text-[#C0ABAE]">Lemak</p>
                    <p className="text-sm font-extrabold">
                      {(selectedFood.fat * portion).toFixed(1)}g
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedFood(null)}
                    className="flex-1 rounded-2xl bg-[#261A1C] text-[#F7F1E8] py-3 text-sm font-bold"
                  >
                    Kembali
                  </button>
                  <button
                    onClick={handleSaveFood}
                    className="flex-[2] rounded-2xl bg-[#C81D25] text-white py-3 text-sm font-bold"
                  >
                    Tambahkan ({Math.round(selectedFood.calories * portion)} kkal)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
