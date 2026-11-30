import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  Grid2X2,
  Home,
  Lock,
  Settings,
  User,
  X,
} from 'lucide-react';
import { ApnaLogo } from './components/ApnaLogo';
import { ProfileDrawer } from './components/ProfileDrawer';
import { OfflineIndicatorBanner } from './components/PwaControls';
import {
  FirstTimeWelcomeModal,
  SecurityLockOverlay,
} from './components/SecurityAndWelcomeModals';
import {
  detectDeviceLanguage,
  getAppStrings,
  isRtlLanguage,
} from './i18n/appStrings';
import { BusinessScreen } from './screens/BusinessScreen';
import {
  CreateGoalScreen,
  GoalDetailScreen,
} from './screens/GoalDetailAndCreateScreens';
import { HomeScreen } from './screens/HomeScreen';
import {
  ProfileScreen,
  RemindersScreen,
} from './screens/ProfileAndRemindersScreens';
import { SavingsMapScreen } from './screens/SavingsMapScreen';
import {
  ApprovalsAndInfoScreen,
  FounderAdminPanelScreen,
  PrivacyPolicyScreen,
  SecurityPreferencesScreen,
  SimpleSettingsScreen,
} from './screens/SimpleSettingsAndInfoScreens';
import {
  AddSavingScreen,
  InsightsScreen,
} from './screens/WalletAddInsightsScreens';
import {
  ALL_SYNC_KEYS,
  createId,
  getAppSettings,
  getBusinessEntries,
  getDefaultPresetGoals,
  getEntries,
  getGoals,
  getLoanRepayments,
  getReminderSettings,
  getSavingsMaps,
  getSecuritySettings,
  getUserProfile,
  hasAgreedToPrivacyWelcome,
  saveAppSettings,
  saveBusinessEntries,
  saveEntries,
  saveGoals,
  saveLoanRepayments,
  saveReminderSettings,
  saveSavingsMaps,
  saveSecuritySettings,
  saveUserProfile,
  setAgreedToPrivacyWelcome,
} from './store/storage';
import {
  AppSettings,
  BusinessAnswers,
  BusinessEntry,
  BusinessToolType,
  GoalCategory,
  LanguageCode,
  LoanRepayment,
  MainTab,
  ReminderSettings,
  SavingsEntry,
  SavingsEntryKind,
  SavingsGoal,
  SavingsMap,
  SecuritySettings,
  SubView,
  UserProfile,
} from './types/apna';
import {
  calculateBusinessSummary,
} from './utils/businessCalculations';
import {
  calculateDashboardSummary,
  calculateGoalWithProgress,
  getTodayIso,
} from './utils/calculations';
import { playSaveConfirmationSound } from './utils/crypto';
import { formatAmountWithCommas, isoToDdmmyyyy } from './utils/numberAndDate';
import {
  restoreFromOfflineDbIfNeeded,
  subscribeCrossTabSync,
  syncOfflineRecordsNow,
} from './utils/offlineSync';
import {
  isReminderDueNow,
  markReminderFired,
  markReminderShownOnOpen,
  REMINDER_NOTIFICATION_BODY,
  REMINDER_NOTIFICATION_TITLE,
  showLocalNotification,
  syncReminderWithServiceWorker,
} from './utils/reminderScheduler';
import { isPublicDemoMode } from './utils/shareLink';

const DEMO_PROFILE: UserProfile = {
  id: 'demo_user',
  name: 'Muhammad',
  email: 'demo@apna.local',
  phone: '',
};

const DEMO_REMINDERS: ReminderSettings = {
  enabled: true,
  frequency: 'DAILY',
  time: '20:00',
  slot: 'SHAAM',
};

const DEMO_SECURITY: SecuritySettings = {
  pinEnabled: false,
  pinHash: '',
  pinSalt: '',
  biometricEnabled: false,
};

export default function App() {
  const isDemoMode = useMemo(() => isPublicDemoMode(), []);

  const [profile, setProfile] = useState<UserProfile>(() =>
    isDemoMode ? DEMO_PROFILE : getUserProfile()
  );
  const [goals, setGoals] = useState<SavingsGoal[]>(() =>
    isDemoMode ? getDefaultPresetGoals() : getGoals()
  );
  const [entries, setEntries] = useState<SavingsEntry[]>(() =>
    isDemoMode ? [] : getEntries()
  );
  const [reminders, setReminders] = useState<ReminderSettings>(() =>
    isDemoMode ? DEMO_REMINDERS : getReminderSettings()
  );
  const [savingsMaps, setSavingsMaps] = useState<SavingsMap[]>(() =>
    isDemoMode ? [] : getSavingsMaps()
  );
  const [businessEntries, setBusinessEntries] = useState<BusinessEntry[]>(() =>
    isDemoMode ? [] : getBusinessEntries()
  );
  const [loanRepayments, setLoanRepayments] = useState<LoanRepayment[]>(() =>
    isDemoMode ? [] : getLoanRepayments()
  );
  const [appSettings, setAppSettings] = useState<AppSettings>(() =>
    isDemoMode
      ? {
          language: detectDeviceLanguage(),
          languageExplicit: false,
          soundEnabled: true,
          passwordHash: '',
          passwordSalt: '',
        }
      : getAppSettings()
  );
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>(() =>
    isDemoMode ? DEMO_SECURITY : getSecuritySettings()
  );
  const [privacyAgreed, setPrivacyAgreed] = useState<boolean>(() =>
    isDemoMode ? true : hasAgreedToPrivacyWelcome()
  );
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() =>
    isDemoMode ? true : !getSecuritySettings().pinEnabled
  );

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [subView, setSubView] = useState<SubView>({ type: 'none' });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeReminderAlert, setActiveReminderAlert] = useState<{
    time: string;
    message: string;
    isDueRing: boolean;
  } | null>(null);
  const hasShownOpenReminderRef = useRef(false);

  const strings = useMemo(
    () => getAppStrings(appSettings.language),
    [appSettings.language]
  );

  useEffect(() => {
    document.documentElement.lang = appSettings.language;
    document.documentElement.dir = isRtlLanguage(appSettings.language) ? 'rtl' : 'ltr';
  }, [appSettings.language]);

  const refreshAll = useCallback(() => {
    if (isDemoMode) return;
    setProfile(getUserProfile());
    setGoals(getGoals());
    setEntries(getEntries());
    setReminders(getReminderSettings());
    setSavingsMaps(getSavingsMaps());
    setBusinessEntries(getBusinessEntries());
    setLoanRepayments(getLoanRepayments());
    setAppSettings(getAppSettings());
    setSecuritySettings(getSecuritySettings());
  }, [isDemoMode]);

  // Offline-first IndexedDB recovery, online auto-sync, and cross-tab live sync
  useEffect(() => {
    if (isDemoMode) return;
    let active = true;

    void restoreFromOfflineDbIfNeeded(ALL_SYNC_KEYS).then((restored) => {
      if (restored && active) {
        refreshAll();
      }
      if (navigator.onLine) {
        void syncOfflineRecordsNow(ALL_SYNC_KEYS);
      }
    });

    const handleOnline = () => {
      void syncOfflineRecordsNow(ALL_SYNC_KEYS);
    };
    window.addEventListener('online', handleOnline);
    const unsub = subscribeCrossTabSync(() => {
      refreshAll();
    });

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      unsub();
    };
  }, [isDemoMode, refreshAll]);

  const goalsWithProgress = useMemo(() => {
    return goals.map((goal) =>
      calculateGoalWithProgress(
        goal,
        entries.filter((e) => e.goalId === goal.id)
      )
    );
  }, [goals, entries]);

  const summary = useMemo(
    () => calculateDashboardSummary(goalsWithProgress, entries),
    [goalsWithProgress, entries]
  );

  const businessSummary = useMemo(
    () => calculateBusinessSummary(businessEntries, loanRepayments, 'ALL'),
    [businessEntries, loanRepayments]
  );

  const businessSummaryMonthly = useMemo(
    () => calculateBusinessSummary(businessEntries, loanRepayments, 'MONTHLY'),
    [businessEntries, loanRepayments]
  );

  // Sync reminder schedule with Service Worker whenever reminder settings change
  useEffect(() => {
    if (isDemoMode) return;
    void syncReminderWithServiceWorker(
      reminders,
      REMINDER_NOTIFICATION_TITLE,
      REMINDER_NOTIFICATION_BODY
    );
  }, [isDemoMode, reminders]);

  // Check reminders on app open, on focus/visibility restore, and every 15s while open
  useEffect(() => {
    if (isDemoMode || !isUnlocked || !privacyAgreed) return;

    const evaluateReminder = (fromInitialOpen: boolean) => {
      if (!reminders.enabled) return;

      if (isReminderDueNow(reminders)) {
        hasShownOpenReminderRef.current = true;
        markReminderFired(reminders);
        void showLocalNotification(
          REMINDER_NOTIFICATION_TITLE,
          REMINDER_NOTIFICATION_BODY,
          {
            ringAlarm: true,
            soundEnabled: appSettings.soundEnabled,
          }
        );
        setActiveReminderAlert({
          time: reminders.time,
          message: REMINDER_NOTIFICATION_BODY,
          isDueRing: true,
        });
        return;
      }

      if (fromInitialOpen && !hasShownOpenReminderRef.current) {
        hasShownOpenReminderRef.current = true;
        markReminderShownOnOpen();
        setActiveReminderAlert({
          time: reminders.time,
          message: REMINDER_NOTIFICATION_BODY,
          isDueRing: false,
        });
      }
    };

    evaluateReminder(true);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        evaluateReminder(false);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    const intervalId = window.setInterval(() => evaluateReminder(false), 15_000);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, [isDemoMode, isUnlocked, privacyAgreed, reminders, appSettings.soundEnabled]);

  const handleUpdateProfile = (next: UserProfile) => {
    if (!isDemoMode) {
      saveUserProfile(next);
    }
    setProfile(next);
  };

  const handleUpdateAppSettings = (next: AppSettings) => {
    if (!isDemoMode) {
      saveAppSettings(next);
    }
    setAppSettings(next);
  };

  const handleChangeLanguage = (language: LanguageCode) => {
    handleUpdateAppSettings({ ...appSettings, language, languageExplicit: true });
  };

  const handleUpdateSecurity = (next: SecuritySettings) => {
    if (isDemoMode) {
      // Never enable persistent PIN locks inside shared public demo sessions
      setSecuritySettings({ ...next, pinEnabled: false });
      setIsUnlocked(true);
      return;
    }
    saveSecuritySettings(next);
    setSecuritySettings(next);
    if (!next.pinEnabled) {
      setIsUnlocked(true);
    }
  };

  const handleSaveMaps = (next: SavingsMap[]) => {
    if (!isDemoMode) {
      saveSavingsMaps(next);
    }
    setSavingsMaps(next);
  };

  const handleUpdateTarget = (goalId: string, targetAmount: number, targetDate: string) => {
    const baseGoals = isDemoMode ? goals : getGoals();
    const nextGoals = baseGoals.map((g) =>
      g.id === goalId ? { ...g, targetAmount, targetDate } : g
    );
    if (!isDemoMode) {
      saveGoals(nextGoals);
    }
    setGoals(nextGoals);
  };

  const handleAddSaving = (
    goalId: string,
    amount: number,
    date: string,
    notes: string,
    kind: SavingsEntryKind = 'add'
  ) => {
    const newEntry: SavingsEntry = {
      id: createId('ent'),
      goalId,
      amount,
      date,
      notes,
      ...(kind === 'withdraw' ? { kind: 'withdraw' as const } : {}),
      createdAt: Date.now(),
    };
    if (isDemoMode) {
      setEntries((prev) => [newEntry, ...prev]);
    } else {
      saveEntries([newEntry, ...getEntries()]);
      setEntries(getEntries());
    }
    if (appSettings.soundEnabled) {
      playSaveConfirmationSound();
    }
  };

  const handleUpdateEntry = (
    entryId: string,
    goalId: string,
    amount: number,
    date: string,
    notes: string
  ) => {
    const baseEntries = isDemoMode ? entries : getEntries();
    const next = baseEntries.map((e) =>
      e.id === entryId ? { ...e, goalId, amount, date, notes } : e
    );
    if (isDemoMode) {
      setEntries(next);
    } else {
      saveEntries(next);
      setEntries(getEntries());
    }
  };

  const handleDeleteEntry = (entryId: string) => {
    if (isDemoMode) {
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
    } else {
      saveEntries(getEntries().filter((e) => e.id !== entryId));
      setEntries(getEntries());
    }
  };

  const handleSaveBusinessEntry = (payload: {
    id?: string;
    tool: BusinessToolType;
    answers: BusinessAnswers;
  }) => {
    const now = Date.now();
    const base = isDemoMode ? businessEntries : getBusinessEntries();
    let next: BusinessEntry[];
    if (payload.id) {
      next = base.map((item) =>
        item.id === payload.id
          ? { ...item, answers: payload.answers, updatedAt: now }
          : item
      );
    } else {
      const created: BusinessEntry = {
        id: createId('biz'),
        tool: payload.tool,
        answers: payload.answers,
        autoDate: getTodayIso(),
        createdAt: now,
        updatedAt: now,
      };
      next = [created, ...base];
    }
    if (isDemoMode) {
      setBusinessEntries(next);
    } else {
      saveBusinessEntries(next);
      setBusinessEntries(getBusinessEntries());
    }
    if (appSettings.soundEnabled) {
      playSaveConfirmationSound();
    }
  };

  const handleSaveBusinessSaving = (payload: {
    amount: number;
    date: string;
    notes: string;
  }) => {
    const now = Date.now();
    const created: BusinessEntry = {
      id: createId('biz'),
      tool: 'earning',
      answers: {
        q3: formatAmountWithCommas(payload.amount),
        q4: isoToDdmmyyyy(payload.date),
        ...(payload.notes ? { q6: payload.notes } : {}),
      },
      autoDate: payload.date,
      createdAt: now,
      updatedAt: now,
    };
    const base = isDemoMode ? businessEntries : getBusinessEntries();
    const next = [created, ...base];
    if (isDemoMode) {
      setBusinessEntries(next);
    } else {
      saveBusinessEntries(next);
      setBusinessEntries(getBusinessEntries());
    }
    if (appSettings.soundEnabled) {
      playSaveConfirmationSound();
    }
  };

  const handleDeleteBusinessEntry = (entryId: string) => {
    const baseEntries = isDemoMode ? businessEntries : getBusinessEntries();
    const nextEntries = baseEntries.filter((e) => e.id !== entryId);
    const baseRepayments = isDemoMode ? loanRepayments : getLoanRepayments();
    const nextRepayments = baseRepayments.filter((r) => r.loanEntryId !== entryId);
    if (isDemoMode) {
      setBusinessEntries(nextEntries);
      setLoanRepayments(nextRepayments);
    } else {
      saveBusinessEntries(nextEntries);
      saveLoanRepayments(nextRepayments);
      setBusinessEntries(getBusinessEntries());
      setLoanRepayments(getLoanRepayments());
    }
  };

  const handleAddLoanRepayment = (payload: {
    loanEntryId: string;
    direction: 'IN_FROM_BORROWER' | 'OUT_TO_LENDER';
    partyName: string;
    amount: number;
    date: string;
    method?: string;
    notes?: string;
  }) => {
    const newRep: LoanRepayment = {
      id: createId('rep'),
      loanEntryId: payload.loanEntryId,
      direction: payload.direction,
      partyName: payload.partyName,
      amount: payload.amount,
      date: payload.date,
      method: payload.method,
      notes: payload.notes,
      createdAt: Date.now(),
    };
    const base = isDemoMode ? loanRepayments : getLoanRepayments();
    const next = [newRep, ...base];
    if (isDemoMode) {
      setLoanRepayments(next);
    } else {
      saveLoanRepayments(next);
      setLoanRepayments(getLoanRepayments());
    }
    if (appSettings.soundEnabled) {
      playSaveConfirmationSound();
    }
  };

  const handleDeleteLoanRepayment = (repaymentId: string) => {
    const base = isDemoMode ? loanRepayments : getLoanRepayments();
    const next = base.filter((r) => r.id !== repaymentId);
    if (isDemoMode) {
      setLoanRepayments(next);
    } else {
      saveLoanRepayments(next);
      setLoanRepayments(getLoanRepayments());
    }
  };

  const handleCreateGoal = (payload: {
    name: string;
    subtitle: string;
    category: GoalCategory;
    targetAmount: number;
    alreadySavedAmount: number;
    startDate: string;
    targetDate: string;
  }) => {
    const newGoal: SavingsGoal = {
      id: createId('goal'),
      name: payload.name,
      subtitle: payload.subtitle,
      category: payload.category,
      targetAmount: payload.targetAmount,
      startDate: payload.startDate,
      targetDate: payload.targetDate,
      isDefaultPreset: false,
      createdAt: Date.now(),
    };
    if (isDemoMode) {
      setGoals((prev) => [...prev, newGoal]);
      if (payload.alreadySavedAmount > 0) {
        const initialEntry: SavingsEntry = {
          id: createId('ent'),
          goalId: newGoal.id,
          amount: payload.alreadySavedAmount,
          date: payload.startDate,
          notes: 'Initial saved amount',
          createdAt: Date.now(),
        };
        setEntries((prev) => [initialEntry, ...prev]);
      }
    } else {
      saveGoals([...getGoals(), newGoal]);
      if (payload.alreadySavedAmount > 0) {
        const initialEntry: SavingsEntry = {
          id: createId('ent'),
          goalId: newGoal.id,
          amount: payload.alreadySavedAmount,
          date: payload.startDate,
          notes: 'Initial saved amount',
          createdAt: Date.now(),
        };
        saveEntries([initialEntry, ...getEntries()]);
      }
      refreshAll();
    }
    setSubView({ type: 'goal_details', goalId: newGoal.id });
  };

  const handleDeleteGoal = (goalId: string) => {
    if (isDemoMode) {
      setGoals((prev) => prev.filter((g) => g.id !== goalId));
      setEntries((prev) => prev.filter((e) => e.goalId !== goalId));
    } else {
      saveGoals(getGoals().filter((g) => g.id !== goalId));
      saveEntries(getEntries().filter((e) => e.goalId !== goalId));
      refreshAll();
    }
    setSubView({ type: 'none' });
    setActiveTab('home');
  };

  const handleUpdateReminders = (next: ReminderSettings) => {
    hasShownOpenReminderRef.current = true;
    if (!isDemoMode) {
      saveReminderSettings(next);
    }
    setReminders(next);
  };

  const selectTab = (tab: MainTab) => {
    setActiveTab(tab);
    setSubView({ type: 'none' });
  };

  const handleDrawerNavigate = (
    target:
      | 'edit_profile'
      | 'account'
      | 'privacy_policy'
      | 'approvals'
      | 'savings_map'
      | 'insights'
      | 'my_earnings'
      | 'security'
      | 'settings'
      | 'more_info'
      | 'support'
      | 'rewards'
  ) => {
    switch (target) {
      case 'edit_profile':
        setSubView({ type: 'settings' });
        break;
      case 'account':
        selectTab('profile');
        break;
      case 'privacy_policy':
        setSubView({ type: 'privacy_policy' });
        break;
      case 'approvals':
      case 'more_info':
        setSubView({ type: 'approvals' });
        break;
      case 'savings_map':
        selectTab('map');
        break;
      case 'insights':
        selectTab('insights');
        break;
      case 'my_earnings':
        selectTab('business');
        break;
      case 'security':
        setSubView({ type: 'security' });
        break;
      case 'settings':
        setSubView({ type: 'settings' });
        break;
      case 'support':
        setSubView({ type: 'support' });
        break;
      case 'rewards':
        setSubView({ type: 'rewards' });
        break;
    }
  };

  const selectedGoal =
    subView.type === 'goal_details'
      ? goalsWithProgress.find((g) => g.id === subView.goalId)
      : undefined;
  const selectedGoalEntries =
    subView.type === 'goal_details'
      ? entries.filter((e) => e.goalId === subView.goalId)
      : [];

  return (
    <div className="min-h-screen bg-[#FFF8F0] text-zinc-950 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-emerald-100 lg:bg-white lg:p-5">
        <div className="px-1 py-2">
          <ApnaLogo variant="inline" tone="dark" iconSizeClass="h-10 w-10" />
        </div>

        <nav className="mt-6 flex-1 space-y-1.5">
          <button
            type="button"
            onClick={() => selectTab('home')}
            className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-bold transition-colors ${
              activeTab === 'home' && subView.type === 'none'
                ? 'bg-emerald-50 text-[#0B7A43]'
                : 'text-zinc-600 hover:bg-emerald-50/60 hover:text-zinc-950'
            }`}
          >
            <Home className="h-5 w-5" />
            <span>{strings.navHome}</span>
          </button>

          <button
            type="button"
            onClick={() => selectTab('map')}
            className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-bold transition-colors ${
              (activeTab === 'map' && subView.type === 'none') || subView.type === 'savings_map'
                ? 'bg-emerald-50 text-[#0B7A43]'
                : 'text-zinc-600 hover:bg-emerald-50/60 hover:text-zinc-950'
            }`}
          >
            <Grid2X2 className="h-5 w-5" />
            <span>{strings.navMap}</span>
          </button>

          <button
            type="button"
            onClick={() => selectTab('business')}
            className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-bold transition-colors ${
              activeTab === 'business' && subView.type === 'none'
                ? 'bg-[#0B7A43] text-white'
                : 'text-[#0B7A43] hover:bg-emerald-50'
            }`}
          >
            <Briefcase className="h-5 w-5" />
            <span>{strings.navBusiness}</span>
          </button>

          <button
            type="button"
            onClick={() => selectTab('insights')}
            className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-bold transition-colors ${
              activeTab === 'insights' && subView.type === 'none'
                ? 'bg-emerald-50 text-[#0B7A43]'
                : 'text-zinc-600 hover:bg-emerald-50/60 hover:text-zinc-950'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span>{strings.navInsights}</span>
          </button>

          <button
            type="button"
            onClick={() => selectTab('profile')}
            className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-bold transition-colors ${
              activeTab === 'profile' && subView.type === 'none'
                ? 'bg-emerald-50 text-[#0B7A43]'
                : 'text-zinc-600 hover:bg-emerald-50/60 hover:text-zinc-950'
            }`}
          >
            <User className="h-5 w-5" />
            <span>{strings.navProfile}</span>
          </button>

          <div className="my-3 border-t border-emerald-100 pt-3 space-y-1">

            <button
              type="button"
              onClick={() => setSubView({ type: 'settings' })}
              className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-bold transition-colors ${
                subView.type === 'settings'
                  ? 'bg-[#FFF3E0] text-[#F97316]'
                  : 'text-zinc-600 hover:bg-orange-50/60 hover:text-zinc-950'
              }`}
            >
              <Settings className="h-5 w-5" />
              <span>{strings.navSettings}</span>
            </button>

            <button
              type="button"
              onClick={() => setSubView({ type: 'security' })}
              className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-bold transition-colors ${
                subView.type === 'security'
                  ? 'bg-emerald-50 text-[#0B7A43]'
                  : 'text-zinc-600 hover:bg-emerald-50/60 hover:text-emerald-900'
              }`}
            >
              <Lock className="h-5 w-5" />
              <span>{strings.navSecurity}</span>
            </button>

            <button
              type="button"
              onClick={() => setSubView({ type: 'reminders' })}
              className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-bold transition-colors ${
                subView.type === 'reminders'
                  ? 'bg-[#FFF3E0] text-[#F97316]'
                  : 'text-zinc-600 hover:bg-orange-50/60 hover:text-zinc-950'
              }`}
            >
              <Bell className="h-5 w-5" />
              <span>{strings.settingReminder}</span>
            </button>
          </div>
        </nav>

        <div className="border-t border-emerald-100 pt-4 text-xs font-medium text-zinc-500">
          {strings.greeting(profile.name)}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-3.5 pb-24 pt-3.5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
        {subView.type === 'goal_details' ? (
          <GoalDetailScreen
            key={subView.goalId}
            goal={selectedGoal}
            entries={selectedGoalEntries}
            strings={strings}
            onUpdateTarget={handleUpdateTarget}
            onAddAmount={handleAddSaving}
            onUpdateEntry={(entryId, amount, date, notes) => {
              if (!selectedGoal) return;
              handleUpdateEntry(entryId, selectedGoal.id, amount, date, notes);
            }}
            onDeleteEntry={handleDeleteEntry}
            onDeleteGoal={handleDeleteGoal}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'create_goal' ? (
          <CreateGoalScreen
            strings={strings}
            onCreateGoal={handleCreateGoal}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'add_saving' ? (
          <AddSavingScreen
            goals={goalsWithProgress}
            businessBalance={businessSummary.currentBalance}
            strings={strings}
            onSaveAmount={({ goalId, amount, date, notes }) => {
              handleAddSaving(goalId, amount, date, notes);
              setSubView({ type: 'none' });
              setActiveTab('home');
            }}
            onSaveBusinessEarning={(payload) => {
              handleSaveBusinessSaving(payload);
              setSubView({ type: 'none' });
              setActiveTab('home');
            }}
            onCancel={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'insights' ? (
          <InsightsScreen
            totalIncome={businessSummary.totalIncome}
            totalExpense={businessSummary.totalExpenses}
            thisMonthIncome={businessSummaryMonthly.totalIncome}
            thisMonthExpense={businessSummaryMonthly.totalExpenses}
            businessEntries={businessEntries}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'reminders' ? (
          <RemindersScreen
            settings={reminders}
            onUpdate={handleUpdateReminders}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'savings_map' ? (
          <SavingsMapScreen
            maps={savingsMaps}
            initialMapId={subView.mapId}
            soundEnabled={appSettings.soundEnabled}
            security={securitySettings}
            strings={strings}
            onSaveMaps={handleSaveMaps}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'settings' ? (
          <SimpleSettingsScreen
            profile={profile}
            appSettings={appSettings}
            reminders={reminders}
            strings={strings}
            onUpdateProfile={handleUpdateProfile}
            onUpdateAppSettings={handleUpdateAppSettings}
            onUpdateReminders={handleUpdateReminders}
            onSyncNow={isDemoMode ? undefined : async () => { await syncOfflineRecordsNow(ALL_SYNC_KEYS); }}
            onOpenSupport={() => setSubView({ type: 'support' })}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'privacy_policy' ? (
          <PrivacyPolicyScreen
            strings={strings}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'security' ? (
          <SecurityPreferencesScreen
            security={securitySettings}
            userLabel={profile.name}
            strings={strings}
            onUpdateSecurity={handleUpdateSecurity}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'admin_panel' ? (
          <FounderAdminPanelScreen
            goals={goalsWithProgress}
            entries={entries}
            maps={savingsMaps}
            isDemoMode={isDemoMode}
            strings={strings}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : subView.type === 'approvals' ||
          subView.type === 'rewards' ||
          subView.type === 'support' ? (
          <ApprovalsAndInfoScreen
            mode={subView.type}
            goals={goalsWithProgress}
            maps={savingsMaps}
            isDemoMode={isDemoMode}
            strings={strings}
            onOpenAdminGate={() => setSubView({ type: 'admin_panel' })}
            onBack={() => setSubView({ type: 'none' })}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeScreen
                profile={profile}
                summary={summary}
                goals={goalsWithProgress}
                savingsMaps={savingsMaps}
                businessBalance={businessSummary.currentBalance}
                businessTotalExpenses={businessSummary.totalExpenses}
                businessEntriesCount={businessEntries.length}
                hasUnreadReminder={reminders.enabled}
                strings={strings}
                onOpenReminders={() => setSubView({ type: 'reminders' })}
                onOpenProfileDrawer={() => setDrawerOpen(true)}
                onOpenCreateGoal={() => setSubView({ type: 'create_goal' })}
                onOpenGoalDetail={(goalId) => setSubView({ type: 'goal_details', goalId })}
                onOpenBusiness={() => selectTab('business')}
                onOpenSavingsMap={() => selectTab('map')}
              />
            )}

            {activeTab === 'map' && (
              <SavingsMapScreen
                maps={savingsMaps}
                soundEnabled={appSettings.soundEnabled}
                security={securitySettings}
                strings={strings}
                onSaveMaps={handleSaveMaps}
                onBack={() => selectTab('home')}
              />
            )}

            {activeTab === 'business' && (
              <BusinessScreen
                entries={businessEntries}
                repayments={loanRepayments}
                strings={strings}
                onSaveEntry={handleSaveBusinessEntry}
                onDeleteEntry={handleDeleteBusinessEntry}
                onAddRepayment={handleAddLoanRepayment}
                onDeleteRepayment={handleDeleteLoanRepayment}
              />
            )}

            {activeTab === 'insights' && (
              <InsightsScreen
                totalIncome={businessSummary.totalIncome}
                totalExpense={businessSummary.totalExpenses}
                thisMonthIncome={businessSummaryMonthly.totalIncome}
                thisMonthExpense={businessSummaryMonthly.totalExpenses}
                businessEntries={businessEntries}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileScreen
                profile={profile}
                isDemoMode={isDemoMode}
                strings={strings}
                onUpdateProfile={handleUpdateProfile}
                onOpenSimpleSettings={() => setSubView({ type: 'settings' })}
              />
            )}
          </>
        )}
      </main>

      {/* Offline Status Banner */}
      <OfflineIndicatorBanner message={strings.offlineBanner} />

      {/* BOTTOM NAVIGATION BAR: Exact 4 equal-width centered buttons (Home, Map, Business, Insights) */}
      <nav
        aria-label="Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-emerald-100 bg-white/95 px-2 pb-1 pt-1 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 items-center justify-items-center">
          <button
            type="button"
            onClick={() => selectTab('home')}
            className={`flex min-h-[50px] w-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'home' && subView.type === 'none'
                ? 'text-[#0B7A43]'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Home className="h-5 w-5" />
            <span className="text-[10px] font-bold">{strings.navHome}</span>
          </button>

          <button
            type="button"
            onClick={() => selectTab('map')}
            className={`flex min-h-[50px] w-full flex-col items-center justify-center gap-0.5 transition-colors ${
              (activeTab === 'map' && subView.type === 'none') || subView.type === 'savings_map'
                ? 'text-[#0B7A43]'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Grid2X2 className="h-5 w-5" />
            <span className="text-[10px] font-bold">{strings.navMap}</span>
          </button>

          <button
            type="button"
            onClick={() => selectTab('business')}
            className={`flex min-h-[50px] w-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'business' && subView.type === 'none'
                ? 'text-[#0B7A43]'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Briefcase className="h-5 w-5" />
            <span className="text-[10px] font-bold">{strings.navBusiness}</span>
          </button>

          <button
            type="button"
            onClick={() => selectTab('insights')}
            className={`flex min-h-[50px] w-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'insights' && subView.type === 'none'
                ? 'text-[#0B7A43]'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span className="text-[10px] font-bold">{strings.navInsights}</span>
          </button>
        </div>
      </nav>

      {/* Profile Side Navigation Drawer */}
      <ProfileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        profile={profile}
        lang={appSettings.language}
        strings={strings}
        onChangeLanguage={handleChangeLanguage}
        onUploadPhoto={(photoDataUrl) => handleUpdateProfile({ ...profile, photoDataUrl })}
        onNavigate={handleDrawerNavigate}
      />

      {/* First-Time Welcome Popup */}
      <FirstTimeWelcomeModal
        open={!isDemoMode && !privacyAgreed && subView.type !== 'privacy_policy' && isUnlocked}
        strings={strings}
        onAgree={() => {
          setAgreedToPrivacyWelcome();
          setPrivacyAgreed(true);
        }}
        onViewPrivacyPolicy={() => setSubView({ type: 'privacy_policy' })}
      />

      {/* In-App Reminder Alert on Open & Scheduled Time */}
      {!isDemoMode && isUnlocked && privacyAgreed && activeReminderAlert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setActiveReminderAlert(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] border border-emerald-200 bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF3E0] text-[#F97316]">
                  <Bell className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#0B7A43]">
                    Apna Hisab · {activeReminderAlert.time}
                  </p>
                  <h3 className="text-base font-extrabold text-zinc-950">
                    {strings.profileRemindersRow}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveReminderAlert(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                aria-label={strings.cancel}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 rounded-2xl bg-[#E8F5E9] px-3.5 py-3 text-sm font-semibold text-zinc-800">
              {activeReminderAlert.message}
            </p>

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => setActiveReminderAlert(null)}
                className="min-h-[44px] flex-1 rounded-xl bg-[#0B7A43] px-4 text-xs font-extrabold text-white shadow-xs hover:brightness-105"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4-Digit PIN & Biometric Security Lock Gate */}
      {!isDemoMode && securitySettings.pinEnabled && !isUnlocked && (
        <SecurityLockOverlay
          security={securitySettings}
          strings={strings}
          onUnlocked={() => setIsUnlocked(true)}
        />
      )}
    </div>
  );
}
