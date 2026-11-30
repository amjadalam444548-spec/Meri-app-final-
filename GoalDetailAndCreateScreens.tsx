import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AmountInput, DateDdmmyyyyInput } from '../components/FormattedInputs';
import { GoalCategoryIcon, getGoalThemeStyle } from '../components/GoalVisuals';
import { AppStrings } from '../i18n/appStrings';
import { GoalCategory, GoalWithProgress, SavingsEntry, SavingsEntryKind } from '../types/apna';
import { addMonthsIso, formatDisplayDate, formatRs, getTodayIso } from '../utils/calculations';
import {
  ddmmyyyyToIso,
  formatAmountWithCommas,
  isoToDdmmyyyy,
  parseAmountInput,
} from '../utils/numberAndDate';

/* ---------------- GOAL DETAIL PAGE ---------------- */
interface GoalDetailScreenProps {
  goal: GoalWithProgress | undefined;
  entries: SavingsEntry[];
  strings: AppStrings;
  onUpdateTarget: (goalId: string, targetAmount: number, targetDate: string) => void;
  onAddAmount: (
    goalId: string,
    amount: number,
    date: string,
    notes: string,
    kind?: SavingsEntryKind
  ) => void;
  onUpdateEntry: (entryId: string, amount: number, date: string, notes: string) => void;
  onDeleteEntry: (entryId: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onBack: () => void;
}

export const GoalDetailScreen: React.FC<GoalDetailScreenProps> = ({
  goal,
  entries,
  strings,
  onUpdateTarget,
  onAddAmount,
  onUpdateEntry,
  onDeleteEntry,
  onDeleteGoal,
  onBack,
}) => {
  const [targetInput, setTargetInput] = useState(
    goal && goal.targetAmount > 0 ? formatAmountWithCommas(goal.targetAmount) : ''
  );
  const [targetDateInput, setTargetDateInput] = useState(
    isoToDdmmyyyy(goal?.targetDate || addMonthsIso(getTodayIso(), 12))
  );
  const [targetError, setTargetError] = useState<string | null>(null);
  const [targetFeedback, setTargetFeedback] = useState<string | null>(null);

  const [entryKind, setEntryKind] = useState<SavingsEntryKind>('add');
  const [addAmountStr, setAddAmountStr] = useState('');
  const [addDate, setAddDate] = useState(isoToDdmmyyyy(getTodayIso()));
  const [addNotes, setAddNotes] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);

  const [editingEntry, setEditingEntry] = useState<SavingsEntry | null>(null);
  const [editAmountStr, setEditAmountStr] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);
  const [confirmDeleteGoal, setConfirmDeleteGoal] = useState(false);

  if (!goal) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-zinc-900 shadow-xs"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          <span>{strings.back}</span>
        </button>
      </div>
    );
  }

  const theme = getGoalThemeStyle(goal.category);
  const pct = Math.round(goal.progressPercentage);

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    setTargetError(null);
    setTargetFeedback(null);

    const parsed = parseAmountInput(targetInput);
    if (parsed === null || parsed < 0) {
      setTargetError(strings.invalidAmountError);
      return;
    }
    const isoDate = ddmmyyyyToIso(targetDateInput);
    if (!isoDate) {
      setTargetError(strings.invalidDateError);
      return;
    }

    onUpdateTarget(goal.id, parsed, isoDate);
    setTargetInput(formatAmountWithCommas(parsed));
    setTargetFeedback(strings.targetUpdatedMsg);
    window.setTimeout(() => setTargetFeedback(null), 2600);
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setAddSuccess(null);

    const parsed = parseAmountInput(addAmountStr);
    if (parsed === null || parsed <= 0) {
      setAddError(strings.invalidAmountError);
      return;
    }
    const isoDate = ddmmyyyyToIso(addDate);
    if (!isoDate) {
      setAddError(strings.invalidDateError);
      return;
    }
    if (entryKind === 'withdraw' && parsed > goal.totalSaved) {
      setAddError(strings.withdrawExceedsSavedError);
      return;
    }

    onAddAmount(goal.id, parsed, isoDate, addNotes.trim(), entryKind);
    setAddAmountStr('');
    setAddNotes('');
    setAddSuccess(entryKind === 'withdraw' ? strings.withdrawSavedMsg : strings.savingAddedMsg);
    window.setTimeout(() => setAddSuccess(null), 2500);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-zinc-800 shadow-xs hover:bg-orange-50"
            aria-label={strings.back}
          >
            <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
          </button>
          <div>
            <h2 className="text-lg font-extrabold text-zinc-950">{goal.name}</h2>
            <p className="text-xs font-medium text-zinc-500">{goal.subtitle}</p>
          </div>
        </div>

        {!goal.isDefaultPreset && (
          <button
            type="button"
            onClick={() => setConfirmDeleteGoal(true)}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            <span>{strings.deleteLabel}</span>
          </button>
        )}
      </div>

      {/* Progress Overview Card */}
      <section className={`rounded-[20px] border ${theme.borderTint} ${theme.cardBg} p-5 shadow-sm`}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className={`flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-2xs ${theme.iconColor}`}>
              <GoalCategoryIcon category={goal.category} className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-600">{strings.kulBachat}</p>
              <p dir="ltr" className="tabular-nums text-2xl font-extrabold text-zinc-950">
                {formatRs(goal.totalSaved)}
              </p>
            </div>
          </div>

          <div className="text-end">
            <span dir="ltr" className="tabular-nums text-xl font-extrabold text-zinc-950">
              {pct}%
            </span>
            <p className="text-xs text-zinc-600">
              {goal.isCompleted ? strings.completedLabel : strings.progressLabel}
            </p>
          </div>
        </div>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-white/80">
          <div
            className={`h-full rounded-full transition-all duration-300 ${theme.progressFill}`}
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/90 p-3">
            <p className="text-[11px] font-medium text-zinc-500">{strings.targetAmountShort}</p>
            <p dir="ltr" className="tabular-nums mt-0.5 text-sm font-bold text-zinc-950 break-words">
              {formatRs(goal.targetAmount)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/90 p-3">
            <p className="text-[11px] font-medium text-zinc-500">{strings.remainingLabel}</p>
            <p dir="ltr" className="tabular-nums mt-0.5 text-sm font-bold text-zinc-950 break-words">
              {formatRs(goal.remainingAmount)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/90 p-3">
            <p className="text-[11px] font-medium text-zinc-500">{strings.dailyPlanLabel}</p>
            <p dir="ltr" className="tabular-nums mt-0.5 text-sm font-bold text-[#F97316] break-words">
              {formatRs(goal.dailySuggestedSavings)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/90 p-3">
            <p className="text-[11px] font-medium text-zinc-500">{strings.monthlyPlanLabel}</p>
            <p dir="ltr" className="tabular-nums mt-0.5 text-sm font-bold text-[#F97316] break-words">
              {formatRs(goal.monthlySuggestedSavings)}
            </p>
          </div>
        </div>
      </section>

      {/* Set / Update Target Amount */}
      <section className="rounded-[20px] bg-white p-5 shadow-sm">
        <h3 className="text-base font-bold text-zinc-950">{strings.setTargetTitle}</h3>
        <form onSubmit={handleSaveTarget} className="mt-3 grid gap-3 sm:grid-cols-3 sm:items-end">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              {strings.targetAmountField}
            </label>
            <AmountInput
              value={targetInput}
              onChange={setTargetInput}
              placeholder="50,000"
              className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/50 px-3.5 text-sm font-bold text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              {strings.targetDateField}
            </label>
            <DateDdmmyyyyInput
              value={targetDateInput}
              onChange={setTargetDateInput}
              className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/50 px-3.5 text-sm text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="min-h-[46px] rounded-xl bg-[#0B7A43] px-4 text-sm font-semibold text-white transition-colors hover:brightness-105"
          >
            {strings.saveTargetBtn}
          </button>
        </form>
        {targetError && (
          <p className="mt-2.5 text-xs font-semibold text-red-700">{targetError}</p>
        )}
        {targetFeedback && (
          <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>{targetFeedback}</span>
          </p>
        )}
      </section>

      {/* Add / Withdraw Saving Form */}
      <section className="rounded-[20px] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-zinc-950">
            {entryKind === 'withdraw' ? strings.withdrawSavingBtn : strings.addSavingTitle}
          </h3>
          <div className="inline-flex rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => {
                setEntryKind('add');
                setAddError(null);
              }}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors ${
                entryKind === 'add'
                  ? 'bg-[#0B7A43] text-white shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              + {strings.addSavingTitle}
            </button>
            <button
              type="button"
              onClick={() => {
                setEntryKind('withdraw');
                setAddError(null);
              }}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors ${
                entryKind === 'withdraw'
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              - {strings.withdrawSavingBtn}
            </button>
          </div>
        </div>
        {addError && (
          <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            {addError}
          </div>
        )}
        {addSuccess && (
          <div className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
            {addSuccess}
          </div>
        )}
        <form onSubmit={handleQuickAdd} className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                {strings.amountRsField}
              </label>
              <AmountInput
                value={addAmountStr}
                onChange={setAddAmountStr}
                placeholder="1,000"
                className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/50 px-3.5 text-base font-bold text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                {strings.dateField}
              </label>
              <DateDdmmyyyyInput
                value={addDate}
                onChange={setAddDate}
                className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/50 px-3.5 text-sm text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-600">
              {strings.noteOptionalField}
            </label>
            <input
              type="text"
              value={addNotes}
              onChange={(e) => setAddNotes(e.target.value)}
              placeholder="..."
              className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/50 px-3.5 text-sm text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-sm hover:brightness-105 ${
              entryKind === 'withdraw'
                ? 'bg-gradient-to-r from-red-500 to-red-600'
                : 'bg-gradient-to-r from-[#FF8C42] to-[#F97316]'
            }`}
          >
            {entryKind === 'withdraw' ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{entryKind === 'withdraw' ? strings.withdrawSavingBtn : strings.saveAmountBtn}</span>
          </button>
        </form>
      </section>

      {/* Goal Entries History */}
      <section className="rounded-[20px] bg-white p-5 shadow-sm">
        <h3 className="text-base font-bold text-zinc-950">
          {strings.savedHistoryTitle} (<span dir="ltr">{entries.length}</span>)
        </h3>
        {entries.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500">{strings.noEntriesYetMsg}</p>
        ) : (
          <div className="mt-3 divide-y divide-zinc-100">
            {entries.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p dir="ltr" className="tabular-nums text-sm font-semibold text-zinc-900 w-fit">
                    {formatDisplayDate(entry.date)}
                  </p>
                  {entry.notes && <p className="truncate text-xs text-zinc-500">{entry.notes}</p>}
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    dir="ltr"
                    className={`tabular-nums me-2 text-sm font-bold ${
                      entry.kind === 'withdraw' ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {entry.kind === 'withdraw' ? '-' : '+'}
                    {formatRs(entry.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEntry(entry);
                      setEditAmountStr(formatAmountWithCommas(entry.amount));
                      setEditDate(isoToDdmmyyyy(entry.date));
                      setEditNotes(entry.notes);
                      setEditError(null);
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-600 hover:bg-orange-50"
                    aria-label={strings.editLabel}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingEntryId(entry.id)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-red-600 hover:bg-red-50"
                    aria-label={strings.deleteLabel}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Edit Entry Modal */}
      {editingEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingEntry(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              setEditError(null);
              const parsed = parseAmountInput(editAmountStr);
              if (parsed === null || parsed <= 0) {
                setEditError(strings.invalidAmountError);
                return;
              }
              const isoDate = ddmmyyyyToIso(editDate);
              if (!isoDate) {
                setEditError(strings.invalidDateError);
                return;
              }
              onUpdateEntry(editingEntry.id, parsed, isoDate, editNotes.trim());
              setEditingEntry(null);
            }}
            className="w-full max-w-md space-y-4 rounded-[20px] bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-zinc-950">{strings.editSavingTitle}</h3>
            {editError && (
              <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {editError}
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                {strings.amountRsField}
              </label>
              <AmountInput
                value={editAmountStr}
                onChange={setEditAmountStr}
                className="min-h-[44px] w-full rounded-xl border border-zinc-200 px-3 text-sm font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                {strings.dateField}
              </label>
              <DateDdmmyyyyInput
                value={editDate}
                onChange={setEditDate}
                className="min-h-[44px] w-full rounded-xl border border-zinc-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">
                {strings.noteOptionalField}
              </label>
              <input
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-zinc-200 px-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="min-h-[44px] rounded-xl border border-zinc-200 px-4 text-sm font-semibold"
              >
                {strings.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#F97316] px-5 text-sm font-bold text-white"
              >
                {strings.saveChangesBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingEntryId)}
        title="Delete Entry?"
        message="Kya aap waqai yeh bachat entry delete karna chahte hain? Total bachat khud update ho jayegi."
        confirmLabel={strings.deleteLabel}
        cancelLabel={strings.cancel}
        onConfirm={() => {
          if (deletingEntryId) onDeleteEntry(deletingEntryId);
          setDeletingEntryId(null);
        }}
        onCancel={() => setDeletingEntryId(null)}
      />

      <ConfirmDialog
        open={confirmDeleteGoal}
        title="Delete Goal?"
        message="Delete this savings goal and all of its entries? This cannot be undone."
        confirmLabel={strings.deleteLabel}
        cancelLabel={strings.cancel}
        onConfirm={() => {
          setConfirmDeleteGoal(false);
          onDeleteGoal(goal.id);
        }}
        onCancel={() => setConfirmDeleteGoal(false)}
      />
    </div>
  );
};

/* ---------------- CREATE CUSTOM GOAL SCREEN ---------------- */
interface CreateGoalScreenProps {
  strings: AppStrings;
  onCreateGoal: (payload: {
    name: string;
    subtitle: string;
    category: GoalCategory;
    targetAmount: number;
    alreadySavedAmount: number;
    startDate: string;
    targetDate: string;
  }) => void;
  onBack: () => void;
}

const GOAL_TEMPLATES: Array<{ category: GoalCategory; label: string; subtitle: string }> = [
  { category: 'GENERAL', label: 'Saving Money', subtitle: 'Aam Bachat' },
  { category: 'EMERGENCY', label: 'Emergency Fund', subtitle: 'Mushkil Waqt Ke Liye' },
  { category: 'DAUGHTER_WEDDING', label: "Daughter's Wedding", subtitle: 'Beti Ki Shaadi' },
  { category: 'CHILDREN_EDUCATION', label: 'Education', subtitle: 'Bachon Ki Parhai' },
  { category: 'TRAVEL', label: 'Visit / Travel', subtitle: 'Kahin Janay Ke Liye' },
  { category: 'HAJJ', label: 'Hajj / Umrah', subtitle: 'Muqaddas Safar' },
];

export const CreateGoalScreen: React.FC<CreateGoalScreenProps> = ({
  strings,
  onCreateGoal,
  onBack,
}) => {
  const todayIso = getTodayIso();
  const [category, setCategory] = useState<GoalCategory>('GENERAL');
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('Mera Naya Maqsad');
  const [targetAmountStr, setTargetAmountStr] = useState('');
  const [alreadySavedStr, setAlreadySavedStr] = useState('0');
  const [startDateStr, setStartDateStr] = useState(isoToDdmmyyyy(todayIso));
  const [targetDateStr, setTargetDateStr] = useState(isoToDdmmyyyy(addMonthsIso(todayIso, 6)));
  const [error, setError] = useState<string | null>(null);

  const targetNum = parseAmountInput(targetAmountStr) ?? 0;
  const savedNum = Math.max(0, parseAmountInput(alreadySavedStr) ?? 0);
  const remainingPreview = Math.max(0, targetNum - savedNum);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Please enter a goal name.');
      return;
    }
    const parsedTarget = parseAmountInput(targetAmountStr);
    if (parsedTarget === null || parsedTarget <= 0) {
      setError(strings.invalidAmountError);
      return;
    }
    const parsedSaved = alreadySavedStr.trim() === '' ? 0 : parseAmountInput(alreadySavedStr);
    if (parsedSaved === null || parsedSaved < 0) {
      setError(strings.invalidAmountError);
      return;
    }
    const startIso = ddmmyyyyToIso(startDateStr);
    const targetIso = ddmmyyyyToIso(targetDateStr);
    if (!startIso || !targetIso) {
      setError(strings.invalidDateError);
      return;
    }
    if (targetIso < startIso) {
      setError('Target date must be on or after starting date.');
      return;
    }

    onCreateGoal({
      name: name.trim().toUpperCase(),
      subtitle: subtitle.trim() || 'Aam Bachat',
      category,
      targetAmount: parsedTarget,
      alreadySavedAmount: parsedSaved,
      startDate: startIso,
      targetDate: targetIso,
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-zinc-800 shadow-xs hover:bg-orange-50"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
        </button>
        <div>
          <h2 className="text-lg font-extrabold text-zinc-950">{strings.createGoalTitle}</h2>
          <p className="text-xs text-zinc-500">{strings.createGoalSub}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-[20px] bg-white p-6 shadow-sm">
        <div>
          <label className="mb-2 block text-xs font-bold text-zinc-700">Category</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {GOAL_TEMPLATES.map((tpl) => {
              const selected = category === tpl.category;
              return (
                <button
                  key={tpl.category}
                  type="button"
                  onClick={() => setCategory(tpl.category)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-start text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-[#0B7A43] bg-emerald-50 text-zinc-950'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-orange-50/40'
                  }`}
                >
                  {tpl.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              {strings.goalNameLabel}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. NEW MOTORCYCLE"
              className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/40 px-3.5 text-sm font-semibold text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              {strings.goalSubtitleLabel}
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Apni Sawari Ke Liye"
              className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/40 px-3.5 text-sm text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              {strings.targetAmountField}
            </label>
            <AmountInput
              value={targetAmountStr}
              onChange={setTargetAmountStr}
              placeholder="100,000"
              className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/40 px-3.5 text-sm font-bold text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              {strings.alreadySavedLabel}
            </label>
            <AmountInput
              value={alreadySavedStr}
              onChange={setAlreadySavedStr}
              placeholder="0"
              className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/40 px-3.5 text-sm font-bold text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-[#FFF3E0] px-4 py-3">
          <span className="text-xs font-semibold text-zinc-700">
            {strings.remainingTargetLabel}
          </span>
          <span dir="ltr" className="tabular-nums text-base font-extrabold text-[#F97316]">
            {formatRs(remainingPreview)}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              {strings.startingDateLabel}
            </label>
            <DateDdmmyyyyInput
              value={startDateStr}
              onChange={setStartDateStr}
              className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/40 px-3.5 text-sm text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-700">
              {strings.targetDateField}
            </label>
            <DateDdmmyyyyInput
              value={targetDateStr}
              onChange={setTargetDateStr}
              className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-[#FFF8F0]/40 px-3.5 text-sm text-zinc-950 focus:border-[#0B7A43] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="min-h-[50px] flex-1 rounded-xl bg-gradient-to-r from-[#0B7A43] to-[#0E8F4E] px-6 text-sm font-bold text-white shadow-sm hover:brightness-105"
          >
            {strings.saveGoalBtn}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[50px] rounded-xl border border-zinc-200 bg-white px-5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            {strings.cancel}
          </button>
        </div>
      </form>
    </div>
  );
};
