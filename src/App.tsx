import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CalendarClock,
  Camera,
  Download,
  Home,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AIView } from './components/AIView';
import { HomeView } from './components/HomeView';
import { InstallModal } from './components/InstallModal';
import { MealsView } from './components/MealsView';
import { OnboardingView } from './components/OnboardingView';
import { ProfileModal } from './components/ProfileModal';
import { ScanModal } from './components/ScanModal';
import { ScheduleView } from './components/ScheduleView';
import { createDefaultState } from './data/defaults';
import {
  AlarmItem,
  AppState,
  ChatMessage,
  HealthCheckLog,
  MealCategory,
  MealEntry,
  PersonalizedPlan,
  TabId,
  UserProfile,
  WorkoutItem,
} from './types';
import { playAlarmChime, showBrowserNotification } from './utils/alarm';
import { createId, getCurrentTime, getTodayKey } from './utils/date';
import { analyzeDailyNutrition } from './utils/nutrition';
import { loadState, saveState } from './utils/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const todayKey = getTodayKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanMealType, setScanMealType] = useState<MealCategory>('siang');
  const [profileOpen, setProfileOpen] = useState(false);
  const [activeAlarmBanner, setActiveAlarmBanner] = useState<AlarmItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  // Listen for Chrome PWA installability & handle app shortcuts
  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
      flashToast('Iron Healty berhasil dipasang!');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (action === 'scan') {
      setScanOpen(true);
    } else if (action === 'schedule') {
      setActiveTab('schedule');
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  async function handleInstallApp() {
    if (!installPrompt) {
      setInstallModalOpen(true);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
      flashToast('Iron Healty sedang dipasang...');
    }
  }

  function flashToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2400);
  }

  // Live alarm checker (every 15 seconds while app is open)
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const day = now.getDay();
      const triggerStamp = `${getTodayKey()} ${hhmm}`;

      const matched = state.alarms.find(
        (a) =>
          a.enabled &&
          a.time === hhmm &&
          a.days.includes(day) &&
          a.lastTriggeredDate !== triggerStamp
      );

      if (matched) {
        setState((prev) => ({
          ...prev,
          alarms: prev.alarms.map((a) =>
            a.id === matched.id ? { ...a, lastTriggeredDate: triggerStamp } : a
          ),
        }));
        setActiveAlarmBanner(matched);
        if (matched.soundEnabled) playAlarmChime();
        showBrowserNotification('Pengingat Iron Healty', `${matched.time} — ${matched.label}`);
      }
    }, 15000);

    return () => clearInterval(timer);
  }, [state.alarms]);

  const todayMeals = useMemo(
    () => state.meals.filter((m) => m.date === todayKey),
    [state.meals, todayKey]
  );

  const todayWorkouts = useMemo(
    () => state.workouts.filter((w) => w.date === todayKey),
    [state.workouts, todayKey]
  );

  const burnedCalories = useMemo(
    () =>
      todayWorkouts
        .filter((w) => w.completed)
        .reduce((sum, w) => sum + w.caloriesBurned, 0),
    [todayWorkouts]
  );

  const waterMl = state.waterByDate[todayKey] || 0;

  const analysis = useMemo(
    () => analyzeDailyNutrition(todayMeals, state.profile, waterMl, burnedCalories),
    [todayMeals, state.profile, waterMl, burnedCalories]
  );

  function handleAddWater(deltaMl: number) {
    setState((prev) => {
      const next = Math.max(0, Math.min(5000, (prev.waterByDate[todayKey] || 0) + deltaMl));
      return {
        ...prev,
        waterByDate: { ...prev.waterByDate, [todayKey]: next },
      };
    });
  }

  function handleAddMeal(entry: MealEntry) {
    setState((prev) => ({ ...prev, meals: [entry, ...prev.meals] }));
    flashToast(`${entry.emoji} ${entry.name} ditambahkan (+${Math.round(entry.calories)} kkal)`);
  }

  function handleDeleteMeal(id: string) {
    setState((prev) => ({ ...prev, meals: prev.meals.filter((m) => m.id !== id) }));
  }

  function handleToggleWorkout(id: string) {
    setState((prev) => ({
      ...prev,
      workouts: prev.workouts.map((w) =>
        w.id === id ? { ...w, completed: !w.completed } : w
      ),
    }));
  }

  function handleAddWorkout(item: WorkoutItem) {
    setState((prev) => ({ ...prev, workouts: [...prev.workouts, item] }));
    flashToast(`Jadwal "${item.title}" disimpan`);
  }

  function handleDeleteWorkout(id: string) {
    setState((prev) => ({ ...prev, workouts: prev.workouts.filter((w) => w.id !== id) }));
  }

  function handleToggleAlarm(id: string) {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    }));
  }

  function handleAddAlarm(alarm: AlarmItem) {
    setState((prev) => ({ ...prev, alarms: [...prev.alarms, alarm] }));
    flashToast(`Alarm ${alarm.time} aktif`);
  }

  function handleDeleteAlarm(id: string) {
    setState((prev) => ({ ...prev, alarms: prev.alarms.filter((a) => a.id !== id) }));
  }

  function handleAddHealthLog(log: HealthCheckLog) {
    setState((prev) => ({
      ...prev,
      healthLogs: [log, ...prev.healthLogs],
      profile: log.weightKg ? { ...prev.profile, weightKg: log.weightKg } : prev.profile,
    }));
    flashToast('Catatan cek kesehatan disimpan');
  }

  function handleDeleteHealthLog(id: string) {
    setState((prev) => ({ ...prev, healthLogs: prev.healthLogs.filter((h) => h.id !== id) }));
  }

  function handleAddMessages(msgs: ChatMessage[]) {
    setState((prev) => ({ ...prev, chatMessages: [...prev.chatMessages, ...msgs] }));
  }

  function handleSaveProfile(profile: UserProfile) {
    setState((prev) => ({ ...prev, profile }));
    flashToast('Profil & target kalori diperbarui');
  }

  function handleResetDemo() {
    setState({ ...createDefaultState(), onboardingCompleted: true });
    flashToast('Data contoh direset ke awal');
  }

  function handleRestartOnboarding() {
    setState((prev) => ({ ...prev, onboardingCompleted: false }));
  }

  function handleCompleteOnboarding({
    profile,
    plan,
    applyScheduleAndAlarms,
    includeSampleMeals,
  }: {
    profile: UserProfile;
    plan: PersonalizedPlan;
    applyScheduleAndAlarms: boolean;
    includeSampleMeals: boolean;
  }) {
    const defaults = createDefaultState();
    const initialHealthLog: HealthCheckLog = {
      id: createId('hc'),
      date: todayKey,
      time: getCurrentTime(),
      weightKg: profile.weightKg,
      notes: 'Pengukuran awal saat setup profil',
    };

    const welcomeMsg: ChatMessage = {
      id: createId('msg'),
      role: 'assistant',
      text: plan.welcomeMessage,
      timestamp: getCurrentTime(),
      mode: 'lokal',
    };

    setState({
      onboardingCompleted: true,
      profile,
      meals: includeSampleMeals ? defaults.meals : [],
      workouts: applyScheduleAndAlarms ? plan.suggestedWorkouts : [],
      alarms: applyScheduleAndAlarms ? plan.suggestedAlarms : [],
      healthLogs: [initialHealthLog],
      waterByDate: { [todayKey]: includeSampleMeals ? 500 : 0 },
      chatMessages: [welcomeMsg],
    });
    setActiveTab('home');
    flashToast(`Selamat datang, ${profile.name}! Rencana dietmu siap 🎉`);
  }

  function openScan(mealType?: MealCategory) {
    if (mealType) {
      setScanMealType(mealType);
    } else {
      const hour = new Date().getHours();
      if (hour < 10) setScanMealType('sarapan');
      else if (hour < 15) setScanMealType('siang');
      else if (hour < 17) setScanMealType('camilan');
      else setScanMealType('malam');
    }
    setScanOpen(true);
  }

  if (!state.onboardingCompleted) {
    return (
      <OnboardingView
        initialProfile={state.profile}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto px-4 pt-2 pb-28 no-scrollbar">
        {installPrompt && !isInstalled && !installBannerDismissed && activeTab === 'home' && (
          <div className="mb-3 rounded-2xl bg-gradient-to-r from-[#341619] to-[#261A1C] border border-[#F0B429]/50 p-3 flex items-center justify-between gap-2.5 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="./icon-192.png"
                alt="Iron Healty"
                className="w-9 h-9 rounded-xl shrink-0 border border-[#F0B429]/40"
              />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#F0B429] truncate">
                  Install Iron Healty
                </p>
                <p className="text-[10px] text-[#C0ABAE] truncate">
                  Pasang di HP/Chrome agar akses lebih cepat
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleInstallApp()}
                className="rounded-xl bg-[#F0B429] text-[#1A0D0E] px-3 py-1.5 text-[11px] font-extrabold flex items-center gap-1 active:scale-95 transition"
              >
                <Download className="w-3.5 h-3.5" /> Install
              </button>
              <button
                type="button"
                onClick={() => setInstallBannerDismissed(true)}
                aria-label="Tutup banner install"
                className="w-7 h-7 rounded-lg bg-white/10 text-[#C0ABAE] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
        {activeTab === 'home' && (
          <HomeView
            todayKey={todayKey}
            profile={state.profile}
            analysis={analysis}
            waterMl={waterMl}
            burnedCalories={burnedCalories}
            todayWorkouts={todayWorkouts}
            alarms={state.alarms}
            onAddWater={handleAddWater}
            onNavigate={setActiveTab}
            onOpenScan={() => openScan()}
            onOpenProfile={() => setProfileOpen(true)}
            onToggleWorkout={handleToggleWorkout}
            isInstalled={isInstalled}
            onOpenInstall={() => void handleInstallApp()}
          />
        )}

        {activeTab === 'meals' && (
          <MealsView
            selectedDate={selectedDate}
            todayKey={todayKey}
            meals={state.meals}
            targets={analysis.targets}
            onChangeDate={setSelectedDate}
            onAddMeal={handleAddMeal}
            onDeleteMeal={handleDeleteMeal}
            onOpenScan={openScan}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            todayKey={todayKey}
            workouts={state.workouts}
            alarms={state.alarms}
            healthLogs={state.healthLogs}
            onToggleWorkout={handleToggleWorkout}
            onAddWorkout={handleAddWorkout}
            onDeleteWorkout={handleDeleteWorkout}
            onToggleAlarm={handleToggleAlarm}
            onAddAlarm={handleAddAlarm}
            onDeleteAlarm={handleDeleteAlarm}
            onAddHealthLog={handleAddHealthLog}
            onDeleteHealthLog={handleDeleteHealthLog}
          />
        )}

        {activeTab === 'ai' && (
          <AIView
            analysis={analysis}
            todayMeals={todayMeals}
            profile={state.profile}
            messages={state.chatMessages}
            onAddMessages={handleAddMessages}
            onOpenProfile={() => setProfileOpen(true)}
          />
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi utama"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] z-30 bg-[#160E10]/95 backdrop-blur-md border-t border-[#3B2529] px-2 pt-2 safe-bottom"
      >
        <div className="grid grid-cols-5 items-end">
          <NavButton
            icon={Home}
            label="Beranda"
            active={activeTab === 'home'}
            onClick={() => setActiveTab('home')}
          />
          <NavButton
            icon={UtensilsCrossed}
            label="Makan"
            active={activeTab === 'meals'}
            onClick={() => setActiveTab('meals')}
          />

          {/* Prominent Center Scan Button */}
          <div className="flex flex-col items-center -mt-6">
            <button
              onClick={() => openScan()}
              aria-label="Scan makanan pakai kamera"
              className="w-14 h-14 rounded-full bg-gradient-to-br from-[#D61F26] to-[#8F1119] text-white shadow-lg border-4 border-[#F0B429] flex items-center justify-center active:scale-95 transition animate-pulse-ring"
            >
              <Camera className="w-6 h-6" />
            </button>
            <span className="text-[10px] font-bold text-[#F0B429] mt-1">Scan</span>
          </div>

          <NavButton
            icon={CalendarClock}
            label="Jadwal"
            active={activeTab === 'schedule'}
            onClick={() => setActiveTab('schedule')}
          />
          <NavButton
            icon={Sparkles}
            label="Tanya AI"
            active={activeTab === 'ai'}
            onClick={() => setActiveTab('ai')}
          />
        </div>
      </nav>

      {/* Active Alarm Banner */}
      {activeAlarmBanner && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[416px] z-50 rounded-2xl bg-[#1C1113] border border-[#F0B429]/50 text-[#F7F1E8] p-4 shadow-xl flex items-center justify-between gap-3 animate-slide-up">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#C81D25] text-[#F0B429] flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-[#22D3EE] font-bold">
                ALARM {activeAlarmBanner.time} ({getCurrentTime()})
              </p>
              <p className="text-sm font-bold truncate">{activeAlarmBanner.label}</p>
            </div>
          </div>
          <button
            onClick={() => setActiveAlarmBanner(null)}
            aria-label="Matikan alarm"
            className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#1C1113] border border-[#F0B429]/45 text-[#F7F1E8] text-xs font-semibold px-4 py-2.5 shadow-lg whitespace-nowrap animate-fade-in">
          {toast}
        </div>
      )}

      {/* Scan Modal */}
      {scanOpen && (
        <ScanModal
          defaultMealType={scanMealType}
          selectedDate={selectedDate}
          geminiApiKey={state.profile.geminiApiKey}
          onSaveApiKey={(apiKey) =>
            setState((prev) => ({
              ...prev,
              profile: { ...prev.profile, geminiApiKey: apiKey },
            }))
          }
          onClose={() => setScanOpen(false)}
          onSaveMeal={handleAddMeal}
        />
      )}

      {/* Profile Modal */}
      {profileOpen && (
        <ProfileModal
          profile={state.profile}
          canInstall={Boolean(installPrompt)}
          isInstalled={isInstalled}
          onInstallApp={() => {
            setProfileOpen(false);
            void handleInstallApp();
          }}
          onSave={handleSaveProfile}
          onResetDemo={handleResetDemo}
          onRestartOnboarding={handleRestartOnboarding}
          onClose={() => setProfileOpen(false)}
        />
      )}

      {/* Download / Install App Modal */}
      {installModalOpen && (
        <InstallModal
          canInstall={Boolean(installPrompt)}
          isInstalled={isInstalled}
          onInstallApp={() => void handleInstallApp()}
          onClose={() => setInstallModalOpen(false)}
        />
      )}
    </div>
  );
}

function NavButton({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: typeof Home;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 py-1 transition ${
        active ? 'text-[#F0B429]' : 'text-[#9F8B8E]'
      }`}
    >
      <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
      <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>{label}</span>
    </button>
  );
}
