export type LanguageCode =
  | 'ur'
  | 'en'
  | 'ar'
  | 'hi'
  | 'bn'
  | 'tr'
  | 'id'
  | 'ms'
  | 'fr'
  | 'es';

export type GoalCategory =
  | 'GENERAL'
  | 'EMERGENCY'
  | 'DAUGHTER_WEDDING'
  | 'CHILDREN_EDUCATION'
  | 'TRAVEL'
  | 'HAJJ'
  | 'UMRAH';

export type ReminderFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type ReminderSlot = 'SUBAH' | 'SHAAM';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  photoDataUrl?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  subtitle: string;
  category: GoalCategory;
  targetAmount: number;
  startDate: string; // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
  isDefaultPreset?: boolean;
  createdAt: number;
}

export type SavingsEntryKind = 'add' | 'withdraw';

export interface SavingsEntry {
  id: string;
  goalId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  notes: string;
  kind?: SavingsEntryKind;
  createdAt: number;
}

export interface ReminderSettings {
  enabled: boolean;
  frequency: ReminderFrequency;
  time: string; // HH:mm
  slot?: ReminderSlot;
}

export interface AppSettings {
  language: LanguageCode;
  languageExplicit?: boolean;
  soundEnabled: boolean;
  passwordHash: string;
  passwordSalt: string;
}

export interface SecuritySettings {
  pinEnabled: boolean;
  pinHash: string;
  pinSalt: string;
  biometricEnabled: boolean;
  biometricCredentialId?: string;
}

export interface SavingsMapBox {
  id: string;
  index: number;
  amount: number;
  completed: boolean;
  completedAt?: number;
}

export interface SavingsMap {
  id: string;
  title: string;
  targetAmount: number;
  durationDays: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  boxes: SavingsMapBox[];
  createdAt: number;
}

/* ---------------- BUSINESS SECTION TYPES ---------------- */
export type BusinessToolType =
  | 'earning'
  | 'expense'
  | 'profit'
  | 'loan_given'
  | 'loan_taken'
  | 'cash_in_hand';

export type BusinessQuestionKey = 'q1' | 'q2' | 'q3' | 'q4' | 'q5' | 'q6';

export type BusinessAnswers = Partial<Record<BusinessQuestionKey, string>>;

export interface BusinessEntry {
  id: string;
  tool: BusinessToolType;
  answers: BusinessAnswers;
  autoDate: string; // YYYY-MM-DD (saved automatically at entry creation)
  createdAt: number;
  updatedAt: number;
}

export type LoanRepaymentDirection = 'IN_FROM_BORROWER' | 'OUT_TO_LENDER';

export interface LoanRepayment {
  id: string;
  loanEntryId: string;
  direction: LoanRepaymentDirection;
  partyName: string;
  amount: number;
  date: string; // YYYY-MM-DD
  method?: string;
  notes?: string;
  createdAt: number;
}

export interface GoalWithProgress extends SavingsGoal {
  totalSaved: number;
  remainingAmount: number;
  progressPercentage: number;
  isCompleted: boolean;
  remainingDays: number;
  remainingMonths: number;
  dailySuggestedSavings: number;
  monthlySuggestedSavings: number;
}

export interface DashboardSummary {
  totalSavings: number;
  monthlySavings: number;
  dailySavings: number;
  activeGoalsCount: number;
  completedGoalsCount: number;
  remainingTargetAmount: number;
}

export interface MonthlySummary {
  monthKey: string;
  monthLabel: string;
  totalAmount: number;
}

export type MainTab = 'home' | 'map' | 'business' | 'insights' | 'profile';

export type SubView =
  | { type: 'none' }
  | { type: 'goal_details'; goalId: string }
  | { type: 'create_goal' }
  | { type: 'add_saving' }
  | { type: 'insights' }
  | { type: 'reminders' }
  | { type: 'savings_map'; mapId?: string }
  | { type: 'settings' }
  | { type: 'privacy_policy' }
  | { type: 'security' }
  | { type: 'rewards' }
  | { type: 'support' }
  | { type: 'approvals' }
  | { type: 'admin_panel' };
