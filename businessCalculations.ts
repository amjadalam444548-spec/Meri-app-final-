import {
  BusinessEntry,
  BusinessQuestionKey,
  BusinessToolType,
  LoanRepayment,
} from '../types/apna';
import { getTodayIso } from './calculations';
import { ddmmyyyyToIso, parseAmountInput } from './numberAndDate';

export type BusinessPeriodFilter = 'ALL' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface BusinessFinancialSummary {
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  loggedProfitTotal: number;
  loansGivenGross: number;
  loansGivenRepaid: number;
  loansGivenOutstanding: number;
  loansTakenGross: number;
  loansTakenRepaid: number;
  loansTakenOutstanding: number;
  latestCashInHandTotal: number;
  currentBalance: number;
}

/**
 * Extracts the effective ISO YYYY-MM-DD date of a business entry,
 * checking its answered date question first and falling back to autoDate.
 */
export function getBusinessEntryIsoDate(entry: BusinessEntry): string {
  let rawDate: string | undefined;
  if (entry.tool === 'earning' || entry.tool === 'expense') {
    rawDate = entry.answers.q4;
  } else if (entry.tool === 'profit') {
    rawDate = entry.answers.q5;
  } else if (entry.tool === 'loan_given' || entry.tool === 'loan_taken') {
    rawDate = entry.answers.q3;
  }
  if (rawDate) {
    const parsed = ddmmyyyyToIso(rawDate);
    if (parsed) return parsed;
  }
  return entry.autoDate || getTodayIso();
}

export function isDateInPeriod(isoDate: string, period: BusinessPeriodFilter, todayIso = getTodayIso()): boolean {
  if (period === 'ALL') return true;
  if (period === 'DAILY') return isoDate === todayIso;
  if (period === 'MONTHLY') return isoDate.slice(0, 7) === todayIso.slice(0, 7);
  if (period === 'YEARLY') return isoDate.slice(0, 4) === todayIso.slice(0, 4);
  // WEEKLY: last 7 days inclusive
  const d = new Date(`${isoDate}T00:00:00`);
  const t = new Date(`${todayIso}T00:00:00`);
  if (Number.isNaN(d.getTime()) || Number.isNaN(t.getTime())) return false;
  const diffDays = Math.floor((t.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays < 7;
}

export function parseBusinessAmount(raw?: string): number {
  if (!raw) return 0;
  const parsed = parseAmountInput(raw);
  return parsed !== null && parsed >= 0 ? parsed : 0;
}

/**
 * Returns the primary numeric amount associated with an entry (for display & search).
 */
export function getBusinessEntryPrimaryAmount(entry: BusinessEntry): number {
  const a = entry.answers;
  switch (entry.tool) {
    case 'earning':
    case 'expense':
      return parseBusinessAmount(a.q3);
    case 'profit': {
      const explicitProfit = parseBusinessAmount(a.q4);
      if (a.q4 && a.q4.trim() !== '') return explicitProfit;
      const received = parseBusinessAmount(a.q2);
      const spent = parseBusinessAmount(a.q3);
      return received - spent;
    }
    case 'loan_given':
    case 'loan_taken':
      return parseBusinessAmount(a.q2);
    case 'cash_in_hand':
      return (
        parseBusinessAmount(a.q1) +
        parseBusinessAmount(a.q2) +
        parseBusinessAmount(a.q3) +
        parseBusinessAmount(a.q4) +
        parseBusinessAmount(a.q5) +
        parseBusinessAmount(a.q6)
      );
  }
}

export function getBusinessEntryPartyOrTitle(entry: BusinessEntry): string {
  const a = entry.answers;
  switch (entry.tool) {
    case 'earning':
      return a.q2 || a.q1 || a.q6 || '';
    case 'expense':
      return a.q2 || a.q1 || a.q6 || '';
    case 'profit':
      return a.q1 || a.q6 || '';
    case 'loan_given':
    case 'loan_taken':
      return a.q1 || a.q6 || '';
    case 'cash_in_hand':
      return '';
  }
}

/**
 * Pure, double-count-free financial calculation engine:
 * - Income = sum of Today's Earning (earning.q3)
 * - Expenses = sum of Today's Expense (expense.q3)
 * - Net Profit = Total Income - Total Expenses
 * - Borrowed money (loan_taken) is NEVER treated as income or profit
 * - Profit tool entries (profit) are tracked in loggedProfitTotal without duplicating earning/expense
 * - Loan repayments are recorded and subtracted from outstanding loan balances separately
 */
export function calculateBusinessSummary(
  entries: BusinessEntry[],
  repayments: LoanRepayment[],
  period: BusinessPeriodFilter = 'ALL',
  todayIso = getTodayIso()
): BusinessFinancialSummary {
  let totalIncome = 0;
  let totalExpenses = 0;
  let loggedProfitTotal = 0;
  let loansGivenGross = 0;
  let loansTakenGross = 0;
  let latestCashInHandTotal = 0;
  let latestCashCreated = -1;

  for (const entry of entries) {
    const isoDate = getBusinessEntryIsoDate(entry);
    const inPeriod = isDateInPeriod(isoDate, period, todayIso);

    if (!inPeriod) continue;

    if (entry.tool === 'cash_in_hand') {
      if (entry.createdAt > latestCashCreated) {
        latestCashCreated = entry.createdAt;
        latestCashInHandTotal = getBusinessEntryPrimaryAmount(entry);
      }
      continue;
    }

    switch (entry.tool) {
      case 'earning':
        totalIncome += parseBusinessAmount(entry.answers.q3);
        break;
      case 'expense':
        totalExpenses += parseBusinessAmount(entry.answers.q3);
        break;
      case 'profit': {
        const hasExplicit = Boolean(entry.answers.q4 && entry.answers.q4.trim() !== '');
        const profitVal = hasExplicit
          ? parseBusinessAmount(entry.answers.q4)
          : parseBusinessAmount(entry.answers.q2) - parseBusinessAmount(entry.answers.q3);
        loggedProfitTotal += profitVal;
        break;
      }
      case 'loan_given':
        loansGivenGross += parseBusinessAmount(entry.answers.q2);
        break;
      case 'loan_taken':
        loansTakenGross += parseBusinessAmount(entry.answers.q2);
        break;
    }
  }

  let loansGivenRepaid = 0;
  let loansTakenRepaid = 0;
  for (const rep of repayments) {
    if (!isDateInPeriod(rep.date, period, todayIso)) continue;
    if (rep.direction === 'IN_FROM_BORROWER') {
      loansGivenRepaid += Math.max(0, rep.amount);
    } else if (rep.direction === 'OUT_TO_LENDER') {
      loansTakenRepaid += Math.max(0, rep.amount);
    }
  }

  const loansGivenOutstanding = Math.max(0, loansGivenGross - loansGivenRepaid);
  const loansTakenOutstanding = Math.max(0, loansTakenGross - loansTakenRepaid);
  const netProfit = totalIncome - totalExpenses;
  const currentBalance =
    latestCashCreated !== -1
      ? latestCashInHandTotal
      : totalIncome - totalExpenses + loansGivenRepaid - loansTakenRepaid;

  return {
    totalIncome,
    totalExpenses,
    netProfit,
    loggedProfitTotal,
    loansGivenGross,
    loansGivenRepaid,
    loansGivenOutstanding,
    loansTakenGross,
    loansTakenRepaid,
    loansTakenOutstanding,
    latestCashInHandTotal,
    currentBalance,
  };
}

export function getLoanRemainingForEntry(
  loanEntry: BusinessEntry,
  repayments: LoanRepayment[]
): { principal: number; repaid: number; remaining: number } {
  const principal = parseBusinessAmount(loanEntry.answers.q2);
  const repaid = repayments
    .filter((r) => r.loanEntryId === loanEntry.id)
    .reduce((sum, r) => sum + Math.max(0, r.amount), 0);
  return {
    principal,
    repaid,
    remaining: Math.max(0, principal - repaid),
  };
}

export function matchesBusinessSearch(entry: BusinessEntry, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const isoDate = getBusinessEntryIsoDate(entry);
  const parts = [
    entry.autoDate,
    isoDate,
    String(getBusinessEntryPrimaryAmount(entry)),
    ...Object.values(entry.answers),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return parts.includes(q);
}

export const BUSINESS_QUESTION_KEYS: BusinessQuestionKey[] = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'];

export function isAmountQuestion(tool: BusinessToolType, key: BusinessQuestionKey): boolean {
  switch (tool) {
    case 'earning':
    case 'expense':
      return key === 'q3';
    case 'profit':
      return key === 'q2' || key === 'q3' || key === 'q4';
    case 'loan_given':
      return key === 'q2';
    case 'loan_taken':
      return key === 'q2' || key === 'q6';
    case 'cash_in_hand':
      return true;
  }
}

export function isDateQuestion(tool: BusinessToolType, key: BusinessQuestionKey): boolean {
  switch (tool) {
    case 'earning':
    case 'expense':
      return key === 'q4';
    case 'profit':
      return key === 'q5';
    case 'loan_given':
    case 'loan_taken':
      return key === 'q3' || key === 'q5';
    case 'cash_in_hand':
      return false;
  }
}

export function isPaymentMethodQuestion(tool: BusinessToolType, key: BusinessQuestionKey): boolean {
  switch (tool) {
    case 'earning':
    case 'expense':
      return key === 'q5';
    case 'loan_given':
    case 'loan_taken':
      return key === 'q4';
    case 'profit':
    case 'cash_in_hand':
      return false;
  }
}
