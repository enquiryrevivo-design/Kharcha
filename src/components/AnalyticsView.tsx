import React, { useMemo, useState } from 'react';
import { Calendar, Download, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import { PAYMENT_METHOD_LABELS } from '../types/finance';
import { computePeriodMetrics } from '../lib/accounting';
import { formatMoney, getTransactionPrimaryAmount } from '../lib/currency';
import { getFinancialMonthBounds, toLocalDateInput } from '../lib/dateUtils';
import {
  exportTransactionsToCSV,
  exportTransactionsToExcel,
  exportTransactionsToPDF,
} from '../lib/exports';
import {
  AnalyticsSkeleton,
  AnimatedMoney,
  ScrollReveal,
  StaggerCard,
  StaggerContainer,
  triggerRipple,
} from './MotionPrimitives';

const METHOD_COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#64748B'];

const GLASS_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'rgba(11, 15, 18, 0.92)',
  backdropFilter: 'blur(12px)',
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: '12px',
  color: '#F8FAFC',
  fontSize: '12px',
  boxShadow: '0 12px 30px -10px rgba(0,0,0,0.7)',
};

export const AnalyticsView: React.FC = () => {
  const { preferences, transactions, categories, wallets, dataLoading } = useFinance();
  const reduced = useReducedMotion();
  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const rates = preferences?.exchangeRates ?? {
    AED: 1,
    INR: 0.04376,
    USD: 3.6725,
    EUR: 3.98,
    GBP: 4.66,
  };
  const monthStartDay = preferences?.financialMonthStartDay ?? 1;

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 2);
    return toLocalDateInput(d);
  });
  const [endDate, setEndDate] = useState(() => toLocalDateInput(new Date()));

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const rangeTransactions = useMemo(() => {
    const sMs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : 0;
    const eMs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : Date.now();
    return transactions.filter((t) => t.timestampMs >= sMs && t.timestampMs <= eMs);
  }, [transactions, startDate, endDate]);

  const summary = useMemo(
    () => computePeriodMetrics(rangeTransactions, primaryCurrency, rates),
    [rangeTransactions, primaryCurrency, rates],
  );

  // Category-wise spending & highest categories
  const categoryStats = useMemo(() => {
    const map = new Map<string, { name: string; total: number; count: number; color: string }>();
    for (const tx of rangeTransactions) {
      if (tx.type !== 'expense') continue;
      const val = getTransactionPrimaryAmount(tx, primaryCurrency, rates);
      const cat = categoryMap.get(tx.categoryId);
      const entry = map.get(tx.categoryName) ?? {
        name: tx.categoryName,
        total: 0,
        count: 0,
        color: cat?.color || '#10B981',
      };
      entry.total = Number((entry.total + val).toFixed(2));
      entry.count += 1;
      map.set(tx.categoryName, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [rangeTransactions, primaryCurrency, rates, categoryMap]);

  // Payment method breakdown
  const paymentMethodStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of rangeTransactions) {
      if (tx.type !== 'expense') continue;
      const label = PAYMENT_METHOD_LABELS[tx.paymentMethod] || tx.paymentMethod;
      const val = getTransactionPrimaryAmount(tx, primaryCurrency, rates);
      map.set(label, Number(((map.get(label) ?? 0) + val).toFixed(2)));
    }
    return Array.from(map.entries())
      .map(([name, value], idx) => ({
        name,
        value,
        color: METHOD_COLORS[idx % METHOD_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [rangeTransactions, primaryCurrency, rates]);

  // Daily spending trend inside custom range
  const dailyTrend = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const tx of rangeTransactions) {
      if (tx.type !== 'expense') continue;
      const key = tx.date.slice(0, 10);
      const val = getTransactionPrimaryAmount(tx, primaryCurrency, rates);
      byDay.set(key, Number(((byDay.get(key) ?? 0) + val).toFixed(2)));
    }
    return Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({ date: date.slice(5), amount }));
  }, [rangeTransactions, primaryCurrency, rates]);

  // 6-month Income vs Expenses & Savings Trend + Month-to-Month comparison
  const monthlySeries = useMemo(() => {
    const now = new Date();
    const list = [];
    for (let offset = -5; offset <= 0; offset += 1) {
      const bounds = getFinancialMonthBounds(now, monthStartDay, offset);
      const txs = transactions.filter(
        (t) => t.timestampMs >= bounds.start.getTime() && t.timestampMs <= bounds.end.getTime(),
      );
      const m = computePeriodMetrics(txs, primaryCurrency, rates);
      list.push({
        month: bounds.label,
        income: m.income,
        expenses: m.expenses,
        savings: m.savings,
      });
    }
    return list;
  }, [transactions, monthStartDay, primaryCurrency, rates]);

  const monthComparison = useMemo(() => {
    if (monthlySeries.length < 2) return null;
    const prev = monthlySeries[monthlySeries.length - 2];
    const cur = monthlySeries[monthlySeries.length - 1];
    const expDelta = cur.expenses - prev.expenses;
    const expPct = prev.expenses > 0 ? Math.round((expDelta / prev.expenses) * 100) : null;
    return { prev, cur, expDelta, expPct };
  }, [monthlySeries]);

  if (dataLoading && transactions.length === 0) {
    return <AnalyticsSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header & Date Range + Export Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Analytics & Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Interactive multi-currency financial breakdown in {primaryCurrency}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl glass-card px-3 py-2 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Analytics start date"
              className="bg-transparent text-slate-900 dark:text-white focus:outline-none"
            />
            <span className="text-slate-400">–</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="Analytics end date"
              className="bg-transparent text-slate-900 dark:text-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              exportTransactionsToCSV(rangeTransactions, wallets, primaryCurrency, rates)
            }
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl glass-card px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/30 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportTransactionsToExcel(rangeTransactions, wallets, primaryCurrency, rates)
            }
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl glass-card px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/30 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              exportTransactionsToPDF(rangeTransactions, wallets, primaryCurrency, rates, {
                income: summary.income,
                expenses: summary.expenses,
                savings: summary.savings,
                periodLabel: `${startDate} to ${endDate}`,
              });
            }}
            className="ripple-surface btn-emerald-glow min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-950 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Period Summary Strip */}
      <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StaggerCard className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Range Income</div>
          <div className="text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            <AnimatedMoney value={summary.income} currency={primaryCurrency} />
          </div>
        </StaggerCard>
        <StaggerCard className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Range Expenses</div>
          <div className="text-xl font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            <AnimatedMoney value={summary.expenses} currency={primaryCurrency} />
          </div>
        </StaggerCard>
        <StaggerCard className="glass-card-hero rounded-2xl p-4">
          <div className="text-xs text-slate-600 dark:text-emerald-200/80">Net Savings</div>
          <div className="text-xl font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            <AnimatedMoney value={summary.savings} currency={primaryCurrency} showSign />
          </div>
        </StaggerCard>
        <StaggerCard className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Month-over-Month Spend</div>
          {monthComparison ? (
            <div className="mt-1 flex items-center gap-1.5">
              {monthComparison.expDelta > 0 ? (
                <TrendingUp className="w-4 h-4 text-rose-500" />
              ) : (
                <TrendingDown className="w-4 h-4 text-emerald-500" />
              )}
              <span className="text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {monthComparison.expPct !== null
                  ? `${monthComparison.expDelta > 0 ? '+' : ''}${monthComparison.expPct}%`
                  : formatMoney(monthComparison.cur.expenses, primaryCurrency)}
              </span>
            </div>
          ) : (
            <div className="text-sm text-slate-500 mt-1">—</div>
          )}
        </StaggerCard>
      </StaggerContainer>

      {/* Charts Grid */}
      <ScrollReveal className="grid lg:grid-cols-12 gap-6">
        {/* Income vs Expenses */}
        <div className="lg:col-span-6 glass-card rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Monthly Income vs Expenses
          </h2>
          <p className="text-xs text-slate-500 mb-4">6-month cashflow comparison</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={GLASS_TOOLTIP_STYLE}
                  formatter={(v) => formatMoney(Number(v), primaryCurrency)}
                />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#10B981"
                  radius={[6, 6, 0, 0]}
                  animationDuration={650}
                />
                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill="#F43F5E"
                  radius={[6, 6, 0, 0]}
                  animationDuration={650}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Savings Trend */}
        <div className="lg:col-span-6 glass-card rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Monthly Savings Trend
          </h2>
          <p className="text-xs text-slate-500 mb-4">Net savings trajectory over 6 cycles</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={GLASS_TOOLTIP_STYLE}
                  formatter={(v) => formatMoney(Number(v), primaryCurrency)}
                />
                <Line
                  type="monotone"
                  dataKey="savings"
                  name="Net Savings"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10B981' }}
                  animationDuration={650}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Spending Trend */}
        <div className="lg:col-span-7 glass-card rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Daily Spending Trend
          </h2>
          <p className="text-xs text-slate-500 mb-4">Selected range daily expenditure</p>
          {dailyTrend.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500">
              No expense data in selected range.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrend} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dailyArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={GLASS_TOOLTIP_STYLE}
                    formatter={(v) => formatMoney(Number(v), primaryCurrency)}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    name="Spent"
                    stroke="#10B981"
                    strokeWidth={2}
                    fill="url(#dailyArea)"
                    animationDuration={650}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Payment Method Breakdown */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Payment Method Breakdown
          </h2>
          <p className="text-xs text-slate-500 mb-4">Cash vs cards vs bank & UPI</p>
          {paymentMethodStats.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500">
              No expense data in selected range.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentMethodStats}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={74}
                      paddingAngle={2}
                      animationDuration={650}
                    >
                      {paymentMethodStats.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={GLASS_TOOLTIP_STYLE}
                      formatter={(v) => formatMoney(Number(v), primaryCurrency)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {paymentMethodStats.map((m) => (
                  <div key={m.name} className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: m.color }}
                      />
                      <span className="truncate text-slate-700 dark:text-slate-300">{m.name}</span>
                    </div>
                    <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                      {formatMoney(m.value, primaryCurrency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* Category-Wise Highest Spending Table */}
      <ScrollReveal className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/60 dark:border-white/[0.06]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Category-Wise & Highest Spending
          </h2>
        </div>

        {categoryStats.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No category spending data for the selected date range.
          </div>
        ) : (
          <div className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
            {categoryStats.map((c) => {
              const share =
                summary.expenses > 0 ? Math.round((c.total / summary.expenses) * 100) : 0;
              return (
                <div
                  key={c.name}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-100/50 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-medium text-slate-900 dark:text-white truncate">
                        {c.name}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                        {formatMoney(c.total, primaryCurrency)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-200/70 dark:bg-white/[0.06] overflow-hidden">
                        <motion.div
                          initial={reduced ? { width: `${share}%` } : { width: 0 }}
                          whileInView={{ width: `${share}%` }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                      </div>
                      <span className="text-xs font-mono text-slate-500 w-16 text-right tabular-nums">
                        {share}% · {c.count}x
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollReveal>
    </div>
  );
};
