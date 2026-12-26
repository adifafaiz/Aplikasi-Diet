import { AppState } from '../types';
import { createDefaultState } from '../data/defaults';

const STORAGE_KEY = 'ironhealty_app_state_v1';
const LEGACY_STORAGE_KEY = 'sehathari_app_state_v1';

export function loadState(): AppState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createDefaultState();
    return {
      onboardingCompleted: Boolean(parsed.onboardingCompleted),
      profile: { ...defaults.profile, ...(parsed.profile || {}) },
      meals: Array.isArray(parsed.meals) ? parsed.meals : defaults.meals,
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : defaults.workouts,
      alarms: Array.isArray(parsed.alarms) ? parsed.alarms : defaults.alarms,
      healthLogs: Array.isArray(parsed.healthLogs) ? parsed.healthLogs : defaults.healthLogs,
      waterByDate: parsed.waterByDate && typeof parsed.waterByDate === 'object' ? parsed.waterByDate : defaults.waterByDate,
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : defaults.chatMessages,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors (e.g. if many large photos were saved)
  }
}
