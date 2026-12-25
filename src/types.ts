export type TabId = 'home' | 'meals' | 'scan' | 'schedule' | 'ai';

export type MealCategory = 'sarapan' | 'siang' | 'malam' | 'camilan';

export type Gender = 'male' | 'female';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';

export type DietGoal = 'lose' | 'maintain' | 'gain';

export type AlarmCategory =
  | 'olahraga'
  | 'kesehatan'
  | 'air'
  | 'makan'
  | 'tidur';

export interface NutritionValues {
  calories: number; // kkal
  protein: number; // gram
  carbs: number; // gram
  fat: number; // gram
  fiber: number; // gram
  sugar: number; // gram
  sodium: number; // mg
}

export interface FoodItem extends NutritionValues {
  id: string;
  name: string;
  servingLabel: string; // e.g., "1 porsi", "1 mangkuk", "100g"
  servingGrams: number;
  category: 'pokok' | 'lauk' | 'sayur' | 'buah' | 'minuman' | 'camilan' | 'sehat';
  emoji: string;
  tags: string[];
}

export interface MealEntry extends NutritionValues {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: MealCategory;
  name: string;
  servingLabel: string;
  portion: number; // multiplier of servingLabel
  time: string; // HH:mm
  emoji: string;
  source: 'manual' | 'camera' | 'ai';
  photoDataUrl?: string;
  aiNotes?: string;
}

export interface WorkoutItem {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  type: 'kardio' | 'kekuatan' | 'fleksibilitas' | 'jalan';
  time: string; // HH:mm
  durationMin: number;
  caloriesBurned: number;
  completed: boolean;
  notes?: string;
}

export interface AlarmItem {
  id: string;
  time: string; // HH:mm
  label: string;
  category: AlarmCategory;
  days: number[]; // 0=Min, 1=Sen, ..., 6=Sab
  enabled: boolean;
  soundEnabled: boolean;
  lastTriggeredDate?: string; // YYYY-MM-DD HH:mm
}

export interface HealthCheckLog {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  weightKg?: number;
  systolic?: number;
  diastolic?: number;
  bloodSugar?: number; // mg/dL
  sleepHours?: number;
  notes?: string;
}

export interface UserProfile {
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: DietGoal;
  waterTargetMl: number;
  geminiApiKey: string;
}

export interface DailyWater {
  [date: string]: number; // ml
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  mode?: 'lokal' | 'gemini';
}

export interface ScanFoodComponent extends NutritionValues {
  id: string;
  name: string;
  grams: number;
  selected: boolean;
}

export interface ScanResult extends NutritionValues {
  name: string;
  servingLabel: string;
  confidence: number;
  isFood: boolean;
  items: ScanFoodComponent[];
  summary: string;
  excesses: string[];
  deficiencies: string[];
  recommendation: string;
  emoji: string;
  mode: 'lokal' | 'gemini';
  warning?: string;
}

export interface AppState {
  onboardingCompleted: boolean;
  profile: UserProfile;
  meals: MealEntry[];
  workouts: WorkoutItem[];
  alarms: AlarmItem[];
  healthLogs: HealthCheckLog[];
  waterByDate: DailyWater;
  chatMessages: ChatMessage[];
}

export interface PersonalizedPlan {
  targets: NutritionTargets;
  goalLabel: string;
  weeklyPaceKg: number;
  estimatedWeeks: number | null;
  weightDiffKg: number;
  summary: string;
  guidance: Array<{ title: string; detail: string; emoji: string }>;
  suggestedWorkouts: WorkoutItem[];
  suggestedAlarms: AlarmItem[];
  welcomeMessage: string;
}

export interface NutritionTargets extends NutritionValues {
  bmr: number;
  tdee: number;
  bmi: number;
  bmiLabel: string;
  waterMl: number;
}

export interface NutritionAnalysis {
  score: number;
  headline: string;
  excesses: Array<{
    nutrient: string;
    detail: string;
    severity: 'warning' | 'high';
  }>;
  deficiencies: Array<{
    nutrient: string;
    detail: string;
  }>;
  positives: string[];
  suggestions: Array<{
    name: string;
    reason: string;
    calories: number;
    emoji: string;
  }>;
  totals: NutritionValues;
  targets: NutritionTargets;
}
