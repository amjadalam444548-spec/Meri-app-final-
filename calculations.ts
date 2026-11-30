import {
  DashboardSummary,
  GoalWithProgress,
  MonthlySummary,
  SavingsEntry,
  SavingsGoal,
} from '../types/apna';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addMonthsIso(baseIso: string, months: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1 + months, d);
  const ry = dt.getFullYear();
  const rm = String(dt.getMonth() + 1).padStart(2, '0');
  const rd = String(dt.getDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function diffDaysInclusiveSafe(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  const days = Math.round((toUtc - fromUtc) / 86_400_000);
  return Math.max(1, days);
}

export function getEntrySignedDelta(entry: SavingsEntry): number {
  const safeAmount = Number.isFinite(entry.amount) ? Math.max(0, entry.amount) : 0;
  return entry.kind === 'withdraw' ? -safeAmount : safeAmount;
}

export function calculateGoalWithProgress(
  goal: SavingsGoal,
  entriesForGoal: SavingsEntry[],
  todayIso: string = getTodayIso()
): GoalWithProgress {
  const totalSaved = Math.max(
    0,
    entriesForGoal.reduce((sum, e) => sum + getEntrySignedDelta(e), 0)
  );
  const target = Math.max(0, goal.targetAmount);
  const remainingAmount = Math.max(0, target - totalSaved);
  const isCompleted = target > 0 && totalSaved >= target;

  const progressPercentage =
    target <= 0
      ? 0
      : isCompleted
        ? 100
        : Math.min(99.99, Math.max(0, (totalSaved / target) * 100));

  const remainingDays = isCompleted ? 0 : diffDaysInclusiveSafe(todayIso, goal.targetDate);
  const remainingMonths = isCompleted ? 0 : Math.max(1, remainingDays / 30);

  const dailySuggestedSavings =
    target <= 0 || isCompleted || remainingAmount <= 0 ? 0 : remainingAmount / remainingDays;
  const monthlySuggestedSavings =
    target <= 0 || isCompleted || remainingAmount <= 0 ? 0 : remainingAmount / remainingMonths;

  return {
    ...goal,
    totalSaved,
    remainingAmount,
    progressPercentage,
    isCompleted,
    remainingDays,
    remainingMonths,
    dailySuggestedSavings,
    monthlySuggestedSavings,
  };
}

export function calculateDashboardSummary(
  goals: GoalWithProgress[],
  entries: SavingsEntry[],
  todayIso: string = getTodayIso()
): DashboardSummary {
  const currentMonthPrefix = todayIso.slice(0, 7);

  const totalSavings = Math.max(
    0,
    entries.reduce((sum, e) => sum + getEntrySignedDelta(e), 0)
  );
  const dailySavings = Math.max(
    0,
    entries
      .filter((e) => e.date === todayIso)
      .reduce((sum, e) => sum + getEntrySignedDelta(e), 0)
  );
  const monthlySavings = Math.max(
    0,
    entries
      .filter((e) => e.date.startsWith(currentMonthPrefix))
      .reduce((sum, e) => sum + getEntrySignedDelta(e), 0)
  );

  const completedGoalsCount = goals.filter((g) => g.isCompleted).length;
  const activeGoalsCount = goals.filter((g) => g.targetAmount > 0 && !g.isCompleted).length;
  const remainingTargetAmount = goals
    .filter((g) => !g.isCompleted)
    .reduce((sum, g) => sum + g.remainingAmount, 0);

  return {
    totalSavings,
    monthlySavings,
    dailySavings,
    activeGoalsCount,
    completedGoalsCount,
    remainingTargetAmount,
  };
}

export function calculateMonthlyReport(
  entries: SavingsEntry[],
  monthsBack = 6
): MonthlySummary[] {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-PK', { month: 'short', year: '2-digit' });
  const results: MonthlySummary[] = [];

  for (let offset = monthsBack - 1; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const totalAmount = Math.max(
      0,
      entries
        .filter((e) => e.date.startsWith(key))
        .reduce((sum, e) => sum + getEntrySignedDelta(e), 0)
    );
    results.push({
      monthKey: key,
      monthLabel: formatter.format(d),
      totalAmount,
    });
  }
  return results;
}

export function formatRs(amount: number): string {
  if (!Number.isFinite(amount)) return 'Rs. 0';
  const safe = Math.max(0, amount);
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(safe);
  return `Rs. ${formatted}`;
}

export function formatSignedRs(amount: number): string {
  if (!Number.isFinite(amount)) return 'Rs. 0';
  const sign = amount < 0 ? '-' : '';
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  return `${sign}Rs. ${formatted}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}
