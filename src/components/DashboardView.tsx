import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  CreditCard,
  Info,
  PiggyBank,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { DatePreset, NavSection, Transaction } from '../types/finance';
import { computePeriodMetrics } from '../lib/accounting';
import { formatMoney, getTransactionPrimaryAmount } from '../lib/currency';
import {
  formatDateDisplay,
  getFinancialMonthBounds,
  getPresetDateBounds,
  toLocalDateInput,
} from '../lib/dateUtils';
import { CategoryIcon } from './BrandMark';
import {
  AnimatedMoney,
  DashboardSkeleton,
  ScrollReveal,
  StaggerCard,
  StaggerContainer,
} from './MotionPrimitives';

interface DashboardViewProps {
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onNavigate: (view: NavSection) => void;
}

const PRESET_LABELS: Array<{ id: DatePreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'this_week', label: 'This Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'custom', label: 'Custom' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  onAddTransaction,
  onEditTransaction,
  onNavigate,
}) => {
  const {
    dataLoading,
    preferences,
    wallets,
    categories,
    transactions,
    budgetStatuses,
    notifications,
    insights,
  } = useFinance();

  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const rates = preferences?.exchangeRates ?? {
    AED: 1,
    INR: 0.04376,
    USD: 3.6725,
    EUR: 3.98,
    GBP: 4.66,
  };
  const monthStartDay = preferences?.financialMonthStartDay ?? 1;
  const dateFormat = preferences?.dateFormat ?? 'DD/MM/YYYY';

  const [preset, setPreset] = useState<DatePreset>('this_month');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return toLocalDateInput(d);
  });
  const [customEnd, setCustomEnd] = useState(() => toLocalDateInput(new Date()));

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );
  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );

  const { availableBalance, creditOutstanding } = useMemo(() => {
    let liquid = 0;
    let debt = 0;
    for (const w of wallets) {
      if (w.isArchived) continue;
      if (w.type === 'credit') {
        debt += Math.max(0, w.balanceInPrimary);
      } else {
        liquid += w.balanceInPrimary;
      }
    }
    return {
      availableBalance: Number(liquid.toFixed(2)),
      creditOutstanding: Number(debt.toFixed(2)),
    };
  }, [wallets]);

  const { startMs, endMs } = useMemo(
    () => getPresetDateBounds(preset, monthStartDay, customStart, customEnd),
    [preset, monthStartDay, customStart, customEnd],
  );

  const periodTransactions = useMemo(
    () => transactions.filter((t) => t.timestampMs >= startMs && t.timestampMs <= endMs),
    [transactions, startMs, endMs],
  );

  const periodMetrics = useMemo(
    () => computePeriodMetrics(periodTransactions, primaryCurrency, rates),
    [periodTransactions, primaryCurrency, rates],
  );

  const todaySpending = useMemo(() => {
    const todayBounds = getPresetDateBounds('today', monthStartDay);
    let total = 0;
    for (const tx of transactions) {
      if (
        tx.type === 'expense' &&
        tx.timestampMs >= todayBounds.startMs &&
        tx.timestampMs <= todayBounds.endMs
      ) {
        total += getTransactionPrimaryAmount(tx, primaryCurrency, rates);
      }
    }
    return Number(total.toFixed(2));
  }, [transactions, monthStartDay, primaryCurrency, rates]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, { name: string; value: number; color: string }>();
    for (const tx of periodTransactions) {
      if (tx.type !== 'expense') continue;
      const val = getTransactionPrimaryAmount(tx, primaryCurrency, rates);
      const cat = categoryMap.get(tx.categoryId);
      const existing = totals.get(tx.categoryName) ?? {
        name: tx.categoryName,
        value: 0,
        color: cat?.color || '#10B981',
      };
      existing.value = Number((existing.value + val).toFixed(2));
      totals.set(tx.categoryName, existing);
    }
    return Array.from(totals.values()).sort((a, b) => b.value - a.value);
  }, [periodTransactions, primaryCurrency, rates, categoryMap]);

  const sixMonthSeries = useMemo(() => {
    const now = new Date();
    const series = [];
    for (let offset = -5; offset <= 0; offset += 1) {
      const bounds = getFinancialMonthBounds(now, monthStartDay, offset);
      const monthTx = transactions.filter(
        (t) =>
          t.timestampMs >= bounds.start.getTime() && t.timestampMs <= bounds.end.getTime(),
      );
      const m = computePeriodMetrics(monthTx, primaryCurrency, rates);
      series.push({
        month: bounds.label,
        income: m.income,
        expense: m.expenses,
      });
    }
    return series;
  }, [transactions, monthStartDay, primaryCurrency, rates]);

  const weeklySpendingData = useMemo(() => {
    const now = new Date();
    const days: Array<{ day: string; amount: number }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
      let amt = 0;
      for (const tx of transactions) {
        if (tx.type === 'expense' && tx.timestampMs >= start && tx.timestampMs <= end) {
          amt += getTransactionPrimaryAmount(tx, primaryCurrency, rates);
        }
      }
      days.push({
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        amount: Number(amt.toFixed(2)),
      });
    }
    return days;
  }, [transactions, primaryCurrency, rates]);

  const spendingTrendData = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const tx of periodTransactions) {
      if (tx.type !== 'expense') continue;
      const dayKey = tx.date.slice(0, 10);
      const val = getTransactionPrimaryAmount(tx, primaryCurrency, rates);
      byDay.set(dayKey, Number(((byDay.get(dayKey) ?? 0) + val).toFixed(2)));
    }
    return Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, amount]) => ({
        label: day.slice(5),
        amount,
      }));
  }, [periodTransactions, primaryCurrency, rates]);

  const recentTransactions = useMemo(
    () => periodTransactions.slice(0, 7),
    [periodTransactions],
  );

  if (dataLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header & Date Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Financial Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time balances & spending in {primaryCurrency}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl glass-card">
            {PRESET_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-all active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                  preset === item.id
                    ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm shadow-emerald-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5 rounded-xl glass-card px-2.5 py-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  aria-label="Start date"
                  className="bg-transparent text-slate-900 dark:text-white focus:outline-none"
                />
                <span className="text-slate-400">–</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  aria-label="End date"
                  className="bg-transparent text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Staggered Primary KPI Glass Grid */}
      <StaggerContainer className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Available Balance (Hero Glass Glow) */}
        <StaggerCard className="col-span-2 md:col-span-1 rounded-2xl glass-card-hero p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Available Balance</span>
            <WalletIcon className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2">
            <div className="text-xl sm:text-2xl font-mono font-bold text-slate-900 dark:text-white">
              <AnimatedMoney value={availableBalance} currency={primaryCurrency} />
            </div>
            {creditOutstanding > 0 ? (
              <div className="mt-1 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 tabular-nums">
                <CreditCard className="w-3 h-3 shrink-0" />
                <span>Card due: {formatMoney(creditOutstanding, primaryCurrency)}</span>
              </div>
            ) : (
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Across {wallets.filter((w) => !w.isArchived && w.type !== 'credit').length} liquid wallets
              </div>
            )}
          </div>
        </StaggerCard>

        {/* Period Income */}
        <StaggerCard className="rounded-2xl glass-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Income</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2">
            <div className="text-lg sm:text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400">
              <AnimatedMoney value={periodMetrics.income} currency={primaryCurrency} />
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {PRESET_LABELS.find((p) => p.id === preset)?.label}
            </div>
          </div>
        </StaggerCard>

        {/* Period Expenses */}
        <StaggerCard className="rounded-2xl glass-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Expenses</span>
            <ArrowDownRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2">
            <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 dark:text-white">
              <AnimatedMoney value={periodMetrics.expenses} currency={primaryCurrency} />
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {periodTransactions.filter((t) => t.type === 'expense').length} transactions
            </div>
          </div>
        </StaggerCard>

        {/* Net Savings & Rate */}
        <StaggerCard className="rounded-2xl glass-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Net Savings</span>
            <PiggyBank className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2">
            <div
              className={`text-lg sm:text-xl font-mono font-bold ${
                periodMetrics.savings >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-500'
              }`}
            >
              <AnimatedMoney value={periodMetrics.savings} currency={primaryCurrency} showSign />
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              {periodMetrics.savings >= 0 ? (
                <TrendingUp className="w-3 h-3 text-emerald-500" />
              ) : (
                <TrendingDown className="w-3 h-3 text-rose-500" />
              )}
              <span className="tabular-nums">{periodMetrics.savingsRate}% savings rate</span>
            </div>
          </div>
        </StaggerCard>

        {/* Today's Spending */}
        <StaggerCard className="rounded-2xl glass-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Daily Spending</span>
            <span className="text-[11px] font-medium text-slate-400">Today</span>
          </div>
          <div className="mt-2">
            <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 dark:text-white">
              <AnimatedMoney value={todaySpending} currency={primaryCurrency} />
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Logged today
            </div>
          </div>
        </StaggerCard>
      </StaggerContainer>

      {/* Notifications & Real Insights Strip */}
      {(notifications.length > 0 || insights.length > 0) && (
        <div className="grid md:grid-cols-2 gap-4">
          {notifications.slice(0, 2).map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => n.actionView && onNavigate(n.actionView)}
              className="text-left rounded-2xl glass-card p-4 flex items-start gap-3 hover:border-emerald-500/40 active:scale-[0.99] transition-all cursor-pointer"
            >
              {n.level === 'danger' || n.level === 'warning' ? (
                <AlertTriangle
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    n.level === 'danger' ? 'text-rose-500' : 'text-amber-500'
                  }`}
                />
              ) : (
                <Info className="w-5 h-5 shrink-0 mt-0.5 text-sky-500" />
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {n.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {n.message}
                </div>
              </div>
            </button>
          ))}

          {insights.slice(0, 2).map((msg, idx) => (
            <div
              key={idx}
              className="rounded-2xl glass-card p-4 flex items-start gap-3"
            >
              <TrendingUp className="w-5 h-5 shrink-0 mt-0.5 text-emerald-500" />
              <div>
                <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Spending Insight
                </div>
                <div className="text-sm text-slate-700 dark:text-slate-200 mt-0.5">{msg}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts Row 1 */}
      <ScrollReveal className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Income vs Expense
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Last 6 financial cycles ({primaryCurrency})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Full Analytics
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sixMonthSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(11, 15, 18, 0.92)',
                    backdropFilter: 'blur(12px)',
                    borderColor: 'rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  formatter={(value) => formatMoney(Number(value), primaryCurrency)}
                />
                <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} animationDuration={650} />
                <Bar dataKey="expense" name="Expenses" fill="#F43F5E" radius={[6, 6, 0, 0]} animationDuration={650} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category Breakdown */}
        <div className="lg:col-span-5 rounded-2xl glass-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Category Breakdown
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Top spending categories
              </p>
            </div>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                No expenses recorded for this period yet.
              </p>
              <button
                type="button"
                onClick={onAddTransaction}
                className="btn-emerald-glow inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Log First Expense
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 items-center flex-1">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown.slice(0, 6)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={2}
                      animationDuration={650}
                    >
                      {categoryBreakdown.slice(0, 6).map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(11, 15, 18, 0.92)',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                      formatter={(val) => formatMoney(Number(val), primaryCurrency)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {categoryBreakdown.slice(0, 5).map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-slate-700 dark:text-slate-300">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums shrink-0">
                      {formatMoney(item.value, primaryCurrency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* Charts Row 2 */}
      <ScrollReveal className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl glass-card p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Weekly Spending
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily totals over the last 7 days
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySpendingData} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(11, 15, 18, 0.92)',
                    borderColor: 'rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  formatter={(v) => formatMoney(Number(v), primaryCurrency)}
                />
                <Bar dataKey="amount" name="Spent" fill="#10B981" radius={[6, 6, 0, 0]} animationDuration={650} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl glass-card p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Spending Trend
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Expense trajectory across selected range
            </p>
          </div>
          {spendingTrendData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              Add expenses to visualize your spending trend.
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={spendingTrendData} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.36} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(11, 15, 18, 0.92)',
                      borderColor: 'rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                    formatter={(v) => formatMoney(Number(v), primaryCurrency)}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    name="Daily Expense"
                    stroke="#10B981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#emeraldGrad)"
                    animationDuration={700}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* Bottom Grid: Recent Transactions & Active Budgets */}
      <ScrollReveal className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl glass-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/70 dark:border-white/[0.06]">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent Transactions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No transactions found in this date range.
              </p>
              <button
                type="button"
                onClick={onAddTransaction}
                className="btn-emerald-glow inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add First Transaction
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
              {recentTransactions.map((tx) => {
                const cat = categoryMap.get(tx.categoryId);
                const wallet = walletMap.get(tx.walletId);
                const primaryVal = getTransactionPrimaryAmount(tx, primaryCurrency, rates);
                const isExpense = tx.type === 'expense';
                const isIncome = tx.type === 'income';

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-200/40 dark:hover:bg-white/[0.03] active:scale-[0.995] transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <CategoryIcon
                        iconName={cat?.icon || (tx.type === 'transfer' ? 'repeat' : 'receipt')}
                        color={cat?.color || (tx.type === 'transfer' ? '#0EA5E9' : '#10B981')}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {tx.description}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                          <span>{tx.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{wallet?.name || 'Wallet'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateDisplay(tx.date, dateFormat)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-mono font-semibold tabular-nums ${
                          isIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isExpense
                              ? 'text-slate-900 dark:text-white'
                              : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {isExpense ? '-' : isIncome ? '+' : ''}
                        {formatMoney(primaryVal, primaryCurrency)}
                      </div>
                      {tx.currency !== primaryCurrency && (
                        <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                          {formatMoney(tx.amount, tx.currency)}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Budget Progress Summary */}
        <div className="lg:col-span-4 rounded-2xl glass-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Budget Health
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Manage
            </button>
          </div>

          {budgetStatuses.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No active budgets configured yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('budgets')}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Create a Budget
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {budgetStatuses.slice(0, 4).map((bs) => {
                const label =
                  bs.budget.scope === 'category'
                    ? bs.budget.categoryName
                    : bs.budget.period === 'weekly'
                      ? 'Weekly Overall'
                      : 'Monthly Overall';
                const barColor =
                  bs.status === 'exceeded'
                    ? 'bg-rose-500'
                    : bs.status === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';
                return (
                  <div key={bs.budget.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {label}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {Math.min(999, bs.percentage)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/70 dark:bg-white/[0.06] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, bs.percentage)}%` }}
                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                        className={`h-full rounded-full ${barColor}`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <span>{formatMoney(bs.spentInPrimary, primaryCurrency)} spent</span>
                      <span>of {formatMoney(bs.allocatedInPrimary, primaryCurrency)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ScrollReveal>
    </div>
  );
};
