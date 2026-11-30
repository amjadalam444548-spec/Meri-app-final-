import { detectDeviceLanguage, SUPPORTED_LANGUAGES } from '../i18n/types';
import {
  AppSettings,
  BusinessEntry,
  GoalCategory,
  LanguageCode,
  LoanRepayment,
  ReminderSettings,
  SavingsEntry,
  SavingsGoal,
  SavingsMap,
  SecuritySettings,
  UserProfile,
} from '../types/apna';
import { addMonthsIso, getTodayIso } from '../utils/calculations';
import { mirrorKeyToOfflineDb } from '../utils/offlineSync';

const KEYS = {
  PROFILE: 'apna_v2_profile',
  GOALS: 'apna_v2_goals',
  ENTRIES: 'apna_v2_entries',
  REMINDERS: 'apna_v2_reminders',
  INITIALIZED: 'apna_v2_initialized',
  // Preserved module keys
  SAVINGS_MAPS: 'apna_v2_savings_maps',
  APP_SETTINGS: 'apna_v2_app_settings',
  SECURITY_SETTINGS: 'apna_v2_security_settings',
  PRIVACY_AGREED: 'apna_v2_privacy_agreed',
  PRIVACY_AGREED_AT: 'apna_v2_privacy_agreed_at',
  ADMIN_CREDENTIAL: 'apna_v2_admin_cred',
  // Business Section keys (additive only)
  BUSINESS_ENTRIES: 'apna_v2_business_entries',
  LOAN_REPAYMENTS: 'apna_v2_loan_repayments',
};

export const ALL_SYNC_KEYS = Object.values(KEYS);

const VALID_LANGUAGES = new Set<string>(SUPPORTED_LANGUAGES.map((l) => l.code));

function normalizeLanguageCode(raw: unknown): LanguageCode | null {
  if (typeof raw === 'string' && VALID_LANGUAGES.has(raw)) {
    return raw as LanguageCode;
  }
  return null;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  const serialized = JSON.stringify(value);
  localStorage.setItem(key, serialized);
  void mirrorKeyToOfflineDb(key, serialized);
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getDefaultPresetGoals(): SavingsGoal[] {
  const today = getTodayIso();
  const target = addMonthsIso(today, 12);
  const now = Date.now();
  return [
    {
      id: 'goal_saving_money',
      name: 'SAVING MONEY',
      subtitle: 'Aam Bachat',
      category: 'GENERAL',
      targetAmount: 0,
      startDate: today,
      targetDate: target,
      isDefaultPreset: true,
      createdAt: now,
    },
    {
      id: 'goal_emergency_fund',
      name: 'EMERGENCY FUND',
      subtitle: 'Mushkil Waqt Ke Liye',
      category: 'EMERGENCY',
      targetAmount: 0,
      startDate: today,
      targetDate: target,
      isDefaultPreset: true,
      createdAt: now + 1,
    },
    {
      id: 'goal_daughters_wedding',
      name: "DAUGHTER'S WEDDING",
      subtitle: 'Beti Ki Shaadi',
      category: 'DAUGHTER_WEDDING',
      targetAmount: 0,
      startDate: today,
      targetDate: target,
      isDefaultPreset: true,
      createdAt: now + 2,
    },
    {
      id: 'goal_education',
      name: 'EDUCATION',
      subtitle: 'Bachon Ki Parhai',
      category: 'CHILDREN_EDUCATION',
      targetAmount: 0,
      startDate: today,
      targetDate: target,
      isDefaultPreset: true,
      createdAt: now + 3,
    },
    {
      id: 'goal_visit',
      name: 'VISIT',
      subtitle: 'Kahin Janay Ke Liye',
      category: 'TRAVEL',
      targetAmount: 0,
      startDate: today,
      targetDate: target,
      isDefaultPreset: true,
      createdAt: now + 4,
    },
    {
      id: 'goal_hajj_umrah',
      name: 'HAJJ / UMRAH',
      subtitle: 'Muqaddas Safar',
      category: 'HAJJ',
      targetAmount: 0,
      startDate: today,
      targetDate: target,
      isDefaultPreset: true,
      createdAt: now + 5,
    },
  ];
}

export function initializeStoreIfNeeded(): void {
  if (localStorage.getItem(KEYS.INITIALIZED) === 'true') return;
  writeJson<UserProfile>(KEYS.PROFILE, {
    id: 'user_muhammad',
    name: 'Muhammad',
    email: 'muhammad@apna.local',
    phone: '',
  });
  writeJson<SavingsGoal[]>(KEYS.GOALS, getDefaultPresetGoals());
  writeJson<SavingsEntry[]>(KEYS.ENTRIES, []);
  localStorage.setItem(KEYS.INITIALIZED, 'true');
  void mirrorKeyToOfflineDb(KEYS.INITIALIZED, 'true');
}

export function getUserProfile(): UserProfile {
  initializeStoreIfNeeded();
  return readJson<UserProfile>(KEYS.PROFILE, {
    id: 'user_muhammad',
    name: 'Muhammad',
    email: 'muhammad@apna.local',
    phone: '',
  });
}

export function saveUserProfile(profile: UserProfile): void {
  writeJson(KEYS.PROFILE, profile);
}

export function getGoals(): SavingsGoal[] {
  initializeStoreIfNeeded();
  const stored = readJson<SavingsGoal[]>(KEYS.GOALS, getDefaultPresetGoals());
  if (!stored.some((g) => g.id === 'goal_saving_money')) {
    const savingMoneyPreset = getDefaultPresetGoals().find(
      (g) => g.id === 'goal_saving_money'
    );
    if (savingMoneyPreset) {
      return [savingMoneyPreset, ...stored];
    }
  }
  return stored;
}

export function saveGoals(goals: SavingsGoal[]): void {
  writeJson(KEYS.GOALS, goals);
}

export function getEntries(): SavingsEntry[] {
  initializeStoreIfNeeded();
  return readJson<SavingsEntry[]>(KEYS.ENTRIES, []).sort((a, b) =>
    b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt - a.createdAt
  );
}

export function saveEntries(entries: SavingsEntry[]): void {
  writeJson(KEYS.ENTRIES, entries);
}

export function getReminderSettings(): ReminderSettings {
  return readJson<ReminderSettings>(KEYS.REMINDERS, {
    enabled: true,
    frequency: 'DAILY',
    time: '20:00',
    slot: 'SHAAM',
  });
}

export function saveReminderSettings(settings: ReminderSettings): void {
  writeJson(KEYS.REMINDERS, settings);
}

/* ---- Module 1: Flexible Savings Maps ---- */
export function getSavingsMaps(): SavingsMap[] {
  return readJson<SavingsMap[]>(KEYS.SAVINGS_MAPS, []).sort(
    (a, b) => b.createdAt - a.createdAt
  );
}

export function saveSavingsMaps(maps: SavingsMap[]): void {
  writeJson(KEYS.SAVINGS_MAPS, maps);
}

/* ---- Business Section: Business Entries & Loan Repayments ---- */
export function getBusinessEntries(): BusinessEntry[] {
  return readJson<BusinessEntry[]>(KEYS.BUSINESS_ENTRIES, []).sort(
    (a, b) => b.createdAt - a.createdAt
  );
}

export function saveBusinessEntries(entries: BusinessEntry[]): void {
  writeJson(KEYS.BUSINESS_ENTRIES, entries);
}

export function getLoanRepayments(): LoanRepayment[] {
  return readJson<LoanRepayment[]>(KEYS.LOAN_REPAYMENTS, []).sort(
    (a, b) => b.createdAt - a.createdAt
  );
}

export function saveLoanRepayments(repayments: LoanRepayment[]): void {
  writeJson(KEYS.LOAN_REPAYMENTS, repayments);
}

/* ---- Module 3: Simple Settings (with Auto Language Detection) ---- */
export function getAppSettings(): AppSettings {
  const detected = detectDeviceLanguage();
  try {
    const raw = localStorage.getItem(KEYS.APP_SETTINGS);
    if (!raw) {
      return {
        language: detected,
        languageExplicit: false,
        soundEnabled: true,
        passwordHash: '',
        passwordSalt: '',
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const validSavedLang = normalizeLanguageCode(parsed.language);
    const language =
      parsed.languageExplicit && validSavedLang ? validSavedLang : detected;
    return {
      language,
      languageExplicit: Boolean(parsed.languageExplicit),
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      passwordHash: typeof parsed.passwordHash === 'string' ? parsed.passwordHash : '',
      passwordSalt: typeof parsed.passwordSalt === 'string' ? parsed.passwordSalt : '',
    };
  } catch {
    return {
      language: detected,
      languageExplicit: false,
      soundEnabled: true,
      passwordHash: '',
      passwordSalt: '',
    };
  }
}

export function saveAppSettings(settings: AppSettings): void {
  writeJson(KEYS.APP_SETTINGS, settings);
}

/* ---- Module 4: Security & Privacy Consent ---- */
export function getSecuritySettings(): SecuritySettings {
  return readJson<SecuritySettings>(KEYS.SECURITY_SETTINGS, {
    pinEnabled: false,
    pinHash: '',
    pinSalt: '',
    biometricEnabled: false,
  });
}

export function saveSecuritySettings(settings: SecuritySettings): void {
  writeJson(KEYS.SECURITY_SETTINGS, settings);
}

export function hasAgreedToPrivacyWelcome(): boolean {
  return localStorage.getItem(KEYS.PRIVACY_AGREED) === 'true';
}

export function getPrivacyAgreedAt(): string | null {
  return localStorage.getItem(KEYS.PRIVACY_AGREED_AT);
}

export function setAgreedToPrivacyWelcome(): void {
  localStorage.setItem(KEYS.PRIVACY_AGREED, 'true');
  const nowIso = new Date().toISOString();
  localStorage.setItem(KEYS.PRIVACY_AGREED_AT, nowIso);
  void mirrorKeyToOfflineDb(KEYS.PRIVACY_AGREED, 'true');
  void mirrorKeyToOfflineDb(KEYS.PRIVACY_AGREED_AT, nowIso);
}

/* ---- Module 4E: Master Admin Credential (salted SHA-256 hash only) ---- */
export interface AdminCredentialRecord {
  email: string;
  passcodeHash: string;
  passcodeSalt: string;
}

export function getAdminCredential(): AdminCredentialRecord | null {
  return readJson<AdminCredentialRecord | null>(KEYS.ADMIN_CREDENTIAL, null);
}

export function saveAdminCredential(record: AdminCredentialRecord): void {
  writeJson(KEYS.ADMIN_CREDENTIAL, record);
}

/* ---- Backup & Restore (Preserves all goals, entries, maps, business entries, repayments, and settings) ---- */
export function exportBackupJson(): string {
  const appSettings = getAppSettings();
  return JSON.stringify(
    {
      app: 'Apna Hisab',
      version: 4,
      exportedAt: new Date().toISOString(),
      profile: getUserProfile(),
      goals: getGoals(),
      entries: getEntries(),
      reminders: getReminderSettings(),
      savingsMaps: getSavingsMaps(),
      businessEntries: getBusinessEntries(),
      loanRepayments: getLoanRepayments(),
      appSettings: {
        language: appSettings.language,
        languageExplicit: appSettings.languageExplicit,
        soundEnabled: appSettings.soundEnabled,
      },
    },
    null,
    2
  );
}

const VALID_CATEGORIES = new Set<GoalCategory>([
  'GENERAL',
  'EMERGENCY',
  'DAUGHTER_WEDDING',
  'CHILDREN_EDUCATION',
  'TRAVEL',
  'HAJJ',
  'UMRAH',
]);

export function importBackupJson(
  jsonText: string
): { ok: true; count: number } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText);
    const validAppHeader = parsed && (parsed.app === 'APNA' || parsed.app === 'Apna Hisab');
    if (!validAppHeader || !Array.isArray(parsed.goals) || !Array.isArray(parsed.entries)) {
      return {
        ok: false,
        error: 'Invalid Apna Hisab backup file. Please select a valid .json backup.',
      };
    }

    const oldToNewGoalId = new Map<string, string>();
    const importedGoals: SavingsGoal[] = [];

    for (const rawGoal of parsed.goals) {
      if (!rawGoal || typeof rawGoal.name !== 'string') continue;
      const newGoalId = String(rawGoal.id || createId('goal'));
      oldToNewGoalId.set(String(rawGoal.id), newGoalId);
      importedGoals.push({
        id: newGoalId,
        name: rawGoal.name,
        subtitle: typeof rawGoal.subtitle === 'string' ? rawGoal.subtitle : 'Aam Bachat',
        category: VALID_CATEGORIES.has(rawGoal.category) ? rawGoal.category : 'GENERAL',
        targetAmount: Math.max(0, Number(rawGoal.targetAmount) || 0),
        startDate: typeof rawGoal.startDate === 'string' ? rawGoal.startDate : getTodayIso(),
        targetDate: typeof rawGoal.targetDate === 'string' ? rawGoal.targetDate : addMonthsIso(getTodayIso(), 12),
        isDefaultPreset: Boolean(rawGoal.isDefaultPreset),
        createdAt: typeof rawGoal.createdAt === 'number' ? rawGoal.createdAt : Date.now(),
      });
    }

    const importedEntries: SavingsEntry[] = [];
    for (const rawEntry of parsed.entries) {
      const mappedGoalId = oldToNewGoalId.get(String(rawEntry?.goalId));
      const amount = Number(rawEntry?.amount);
      if (!mappedGoalId || !Number.isFinite(amount) || amount <= 0) continue;
      importedEntries.push({
        id: createId('ent'),
        goalId: mappedGoalId,
        amount,
        date: typeof rawEntry.date === 'string' ? rawEntry.date : getTodayIso(),
        notes: typeof rawEntry.notes === 'string' ? rawEntry.notes : '',
        ...(rawEntry?.kind === 'withdraw' ? { kind: 'withdraw' as const } : {}),
        createdAt: typeof rawEntry.createdAt === 'number' ? rawEntry.createdAt : Date.now(),
      });
    }

    if (Array.isArray(parsed.savingsMaps)) {
      const validMaps: SavingsMap[] = parsed.savingsMaps.filter(
        (m: unknown): m is SavingsMap =>
          Boolean(m && typeof m === 'object' && typeof (m as SavingsMap).title === 'string' && Array.isArray((m as SavingsMap).boxes))
      );
      saveSavingsMaps(validMaps);
    }

    let importedBizCount = 0;
    if (Array.isArray(parsed.businessEntries)) {
      const validBiz = parsed.businessEntries.filter(
        (b: unknown): b is BusinessEntry =>
          Boolean(
            b &&
              typeof b === 'object' &&
              typeof (b as BusinessEntry).tool === 'string' &&
              typeof (b as BusinessEntry).answers === 'object'
          )
      );
      saveBusinessEntries(validBiz);
      importedBizCount += validBiz.length;
    }

    if (Array.isArray(parsed.loanRepayments)) {
      const validRepayments = parsed.loanRepayments.filter(
        (r: unknown): r is LoanRepayment =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as LoanRepayment).loanEntryId === 'string' &&
              Number.isFinite((r as LoanRepayment).amount)
          )
      );
      saveLoanRepayments(validRepayments);
      importedBizCount += validRepayments.length;
    }

    if (parsed.profile && typeof parsed.profile.name === 'string') {
      saveUserProfile({
        id: String(parsed.profile.id || 'user_muhammad'),
        name: parsed.profile.name.trim() || 'Muhammad',
        email: typeof parsed.profile.email === 'string' ? parsed.profile.email : 'muhammad@apna.local',
        phone: typeof parsed.profile.phone === 'string' ? parsed.profile.phone : '',
        photoDataUrl: typeof parsed.profile.photoDataUrl === 'string' ? parsed.profile.photoDataUrl : undefined,
      });
    }

    if (parsed.reminders && typeof parsed.reminders.enabled === 'boolean') {
      saveReminderSettings({
        enabled: parsed.reminders.enabled,
        frequency: parsed.reminders.frequency || 'DAILY',
        time: parsed.reminders.time || '20:00',
        slot: parsed.reminders.slot || 'SHAAM',
      });
    }

    if (parsed.appSettings && typeof parsed.appSettings === 'object') {
      const prev = getAppSettings();
      const restoredLang = normalizeLanguageCode(parsed.appSettings.language);
      saveAppSettings({
        ...prev,
        language: restoredLang ?? prev.language,
        languageExplicit:
          typeof parsed.appSettings.languageExplicit === 'boolean'
            ? parsed.appSettings.languageExplicit
            : Boolean(restoredLang),
        soundEnabled:
          typeof parsed.appSettings.soundEnabled === 'boolean'
            ? parsed.appSettings.soundEnabled
            : prev.soundEnabled,
      });
    }

    saveGoals(importedGoals.length > 0 ? importedGoals : getDefaultPresetGoals());
    saveEntries(importedEntries);
    localStorage.setItem(KEYS.INITIALIZED, 'true');
    void mirrorKeyToOfflineDb(KEYS.INITIALIZED, 'true');

    const mapCount = Array.isArray(parsed.savingsMaps) ? parsed.savingsMaps.length : 0;
    return {
      ok: true,
      count: importedGoals.length + importedEntries.length + mapCount + importedBizCount,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse backup JSON file.',
    };
  }
}

export function resetAllData(): void {
  saveUserProfile({
    id: 'user_muhammad',
    name: 'Muhammad',
    email: 'muhammad@apna.local',
    phone: '',
  });
  saveGoals(getDefaultPresetGoals());
  saveEntries([]);
  saveSavingsMaps([]);
  saveBusinessEntries([]);
  saveLoanRepayments([]);
}
