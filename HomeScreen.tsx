import React, { useState } from 'react';
import {
  Bell,
  Briefcase,
  Eye,
  EyeOff,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { ApnaLogo } from '../components/ApnaLogo';
import { GoalCategoryIcon } from '../components/GoalVisuals';
import { AppStrings } from '../i18n/appStrings';
import {
  DashboardSummary,
  GoalCategory,
  GoalWithProgress,
  SavingsMap,
  UserProfile,
} from '../types/apna';
import { formatRs, formatSignedRs } from '../utils/calculations';
import { getInitials } from '../utils/crypto';

interface HomeScreenProps {
  profile: UserProfile;
  summary: DashboardSummary;
  goals: GoalWithProgress[];
  savingsMaps: SavingsMap[];
  businessBalance: number;
  businessTotalExpenses: number;
  businessEntriesCount: number;
  hasUnreadReminder: boolean;
  strings: AppStrings;
  onOpenReminders: () => void;
  onOpenProfileDrawer: () => void;
  onOpenCreateGoal: () => void;
  onOpenGoalDetail: (goalId: string) => void;
  onOpenBusiness: () => void;
  onOpenSavingsMap: () => void;
}

interface HomeToolItem {
  id: string;
  title: string;
  isBusiness?: boolean;
  goalId?: string;
  category?: GoalCategory;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  summary,
  goals,
  savingsMaps,
  businessBalance,
  businessTotalExpenses,
  businessEntriesCount,
  hasUnreadReminder,
  strings,
  onOpenReminders,
  onOpenProfileDrawer,
  onOpenCreateGoal,
  onOpenGoalDetail,
  onOpenBusiness,
  onOpenSavingsMap,
}) => {
  const [balanceVisible, setBalanceVisible] = useState(false);
  const initials = getInitials(profile.name);

  // Saving Money and Expense are 100% separate:
  // Savings only increase on adding saving and only decrease on withdrawing from Saving Money itself.
  const mapsSavedTotal = savingsMaps.reduce(
    (sum, m) => sum + m.boxes.filter((b) => b.completed).reduce((s, b) => s + b.amount, 0),
    0
  );
  const onlySavingTotal = summary.totalSavings + mapsSavedTotal;

  const goalById = new Map(goals.map((g) => [g.id, g]));

  // Exact required order of 6 Home Screen tools:
  // 1. Business, 2. Saving Money, 3. Emergency, 4. Hajj and Umrah, 5. Education, 6. Visit
  const homeTools: HomeToolItem[] = [
    {
      id: 'tool_business',
      title: strings.homeToolBusiness,
      isBusiness: true,
    },
    {
      id: 'tool_saving_money',
      title: strings.homeToolSavingMoney,
      goalId: 'goal_saving_money',
      category: 'GENERAL',
    },
    {
      id: 'tool_emergency',
      title: strings.homeToolEmergency,
      goalId: 'goal_emergency_fund',
      category: 'EMERGENCY',
    },
    {
      id: 'tool_hajj_umrah',
      title: strings.homeToolHajjUmrah,
      goalId: 'goal_hajj_umrah',
      category: 'HAJJ',
    },
    {
      id: 'tool_education',
      title: strings.homeToolEducation,
      goalId: 'goal_education',
      category: 'CHILDREN_EDUCATION',
    },
    {
      id: 'tool_visit',
      title: strings.homeToolVisit,
      goalId: 'goal_visit',
      category: 'TRAVEL',
    },
  ];

  return (
    <div className="space-y-3.5">
      {/* APNA HISAB GREEN TOP HEADER */}
      <section className="rounded-[22px] bg-gradient-to-br from-[#0B7A43] via-[#0D874B] to-[#086236] p-4 text-white shadow-sm">
        <div dir="ltr" className="flex items-center justify-between gap-2">
          <ApnaLogo
            variant="inline"
            tone="light"
            iconSizeClass="h-10 w-10"
            showSubtitles={false}
          />

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenReminders}
              aria-label={strings.profileRemindersRow}
              className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <Bell className="h-4.5 w-4.5" />
              {hasUnreadReminder && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FF8C42] ring-2 ring-[#0B7A43]" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenProfileDrawer}
              aria-label="Open Profile Drawer"
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-white/20 text-xs font-extrabold text-white ring-2 ring-white/60 transition-transform active:scale-95"
            >
              {profile.photoDataUrl ? (
                <img
                  src={profile.photoDataUrl}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </button>
          </div>
        </div>

        {/* RS Indicator on the LEFT side + Eye toggle + New Goal pill */}
        <div
          dir="ltr"
          className="mt-3.5 flex items-center justify-between gap-3 rounded-2xl bg-black/15 px-3.5 py-2.5"
        >
          <div className="min-w-0 text-left">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-emerald-50">
                RS
              </span>
              <span className="tabular-nums text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {balanceVisible ? formatRs(onlySavingTotal) : 'Rs. ****'}
              </span>
              <button
                type="button"
                onClick={() => setBalanceVisible((v) => !v)}
                aria-label={balanceVisible ? 'Hide balance' : 'Show balance'}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                {balanceVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setBalanceVisible((v) => !v)}
              className="mt-0.5 text-[11px] font-semibold text-emerald-100 hover:text-white"
            >
              {balanceVisible ? strings.tapToHideBalance : strings.tapToViewBalance}
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCreateGoal}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-[#FF8C42] px-3.5 text-xs font-bold text-white shadow-xs hover:brightness-105"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>{strings.createGoalPill}</span>
          </button>
        </div>

        {/* 3 Separate Dashboard Boxes: Total Saved, Total Spent, Cash in Hand */}
        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/10 px-2 py-1.5">
            <p className="text-[10px] font-medium text-emerald-100">{strings.totalSaved}</p>
            <p dir="ltr" className="tabular-nums text-xs font-extrabold text-white">
              {balanceVisible ? formatRs(onlySavingTotal) : 'Rs. ****'}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 px-2 py-1.5">
            <p className="text-[10px] font-medium text-emerald-100">{strings.totalSpent}</p>
            <p dir="ltr" className="tabular-nums text-xs font-extrabold text-white">
              {balanceVisible ? formatRs(businessTotalExpenses) : 'Rs. ****'}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 px-2 py-1.5">
            <p className="text-[10px] font-medium text-emerald-100">{strings.cashInHandLabel}</p>
            <p dir="ltr" className="tabular-nums text-xs font-extrabold text-white">
              {balanceVisible ? formatSignedRs(businessBalance) : 'Rs. ****'}
            </p>
          </div>
        </div>
      </section>

      {/* SIX MAIN HOME SCREEN TOOLS:
          2 tools per row x 3 rows, four-sided rectangular boxes (rounded-none), equal dimensions, green-and-cream theme */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-zinc-950">{strings.homeToolsHeading}</h3>
            <p className="text-[11px] text-zinc-500">{strings.homeToolsSubheading}</p>
          </div>
          <button
            type="button"
            onClick={onOpenSavingsMap}
            className="shrink-0 border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-[#0B7A43] hover:bg-emerald-100"
          >
            {strings.openSavingsMap}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 auto-rows-fr">
          {homeTools.map((tool) => {
            const matchedGoal = tool.goalId ? goalById.get(tool.goalId) : undefined;
            const pct = matchedGoal ? Math.round(matchedGoal.progressPercentage) : 0;

            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  if (tool.isBusiness) {
                    onOpenBusiness();
                  } else if (tool.goalId) {
                    onOpenGoalDetail(tool.goalId);
                  }
                }}
                className="flex h-full min-h-[118px] w-full flex-col justify-between rounded-none border border-emerald-700/25 bg-white p-3.5 text-start shadow-2xs transition-colors hover:border-[#0B7A43] hover:bg-[#E8F5E9]/45 active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-none bg-[#E8F5E9] text-[#0B7A43]">
                    {tool.isBusiness ? (
                      <Briefcase className="h-4.5 w-4.5" />
                    ) : (
                      <GoalCategoryIcon
                        category={tool.category ?? 'GENERAL'}
                        className="h-4.5 w-4.5"
                      />
                    )}
                  </div>
                </div>

                <div className="mt-2 min-w-0">
                  <h4 className="text-sm font-extrabold leading-snug text-zinc-950 break-words line-clamp-2">
                    {tool.title}
                  </h4>
                </div>

                {tool.isBusiness ? (
                  <div className="mt-2.5 w-full">
                    <div className="h-1.5 w-full bg-emerald-100">
                      <div
                        className="h-full bg-[#0B7A43]"
                        style={{ width: businessEntriesCount > 0 ? '100%' : '0%' }}
                      />
                    </div>
                    <p dir="ltr" className="tabular-nums mt-1.5 text-[11px] font-bold text-zinc-700">
                      {balanceVisible ? formatSignedRs(businessBalance) : 'Rs. ****'} · {businessEntriesCount}
                    </p>
                  </div>
                ) : (
                  <div className="mt-2.5 w-full">
                    <div className="h-1.5 w-full bg-zinc-200/80">
                      <div
                        className="h-full bg-[#0B7A43] transition-all duration-300"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <p dir="ltr" className="tabular-nums mt-1.5 text-[11px] font-bold text-zinc-700">
                      {pct}% ·{' '}
                      {matchedGoal
                        ? `${formatRs(matchedGoal.totalSaved)} / ${formatRs(matchedGoal.targetAmount)}`
                        : 'Rs. 0 / Rs. 0'}
                    </p>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* PERMANENT TRANSPARENCY FOOTER */}
      <section className="space-y-2.5 pt-1">
        <p className="text-center text-xs font-extrabold text-[#0B7A43] sm:text-sm" dir="auto">
          {strings.homeTransparencyLine}
        </p>

        <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-start gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B7A43]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div className="space-y-0.5 text-[11px] font-semibold text-zinc-700 sm:text-xs">
              <p>{strings.homeTransparencyBox1}</p>
              <p>{strings.homeTransparencyBox2}</p>
              <p>{strings.homeTransparencyBox3}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
