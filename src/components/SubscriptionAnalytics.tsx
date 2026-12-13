import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PiggyBank, Sparkles, TrendingUp } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  SUBSCRIPTION_CATEGORY_META,
  Subscription,
  SubscriptionPayment,
} from '../types/finance';
import { convertCurrency, formatMoney } from '../lib/currency';
import {
  formatFrequencyLabel,
  getMonthlyEquivalent,
  getProviderInitials,
  getSubscriptionOccurrencesInMonth,
  getSubscriptionPaymentPrimaryAmount,
  getYearlyEquivalent,
} from '../lib/subscriptions';

interface SubscriptionAnalyticsProps {
  subscriptions: Subscription[];
  payments: SubscriptionPayment[];
  onViewDetail: (sub: Subscription) => void;
}

const GLASS_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'rgba(11, 15, 18, 0.92)',
  backdropFilter: 'blur(12px)',
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: '12px',
  color: '#F8FAFC',
  fontSize: '12px',
  boxShadow: '0 12px 30px -10px rgba(0,0,0,0.7)',
};

export const SubscriptionAnalytics: React.FC<SubscriptionAnalyticsProps> = ({
  subscriptions,
  payments,
  onViewDetail,
}) => {
  const { preferences } = useFinance();
  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const rates = preferences?.exchangeRates ?? {
    AED: 1,
    INR: 0.04376,
    USD: 3.6725,
    EUR: 3.98,
    GBP: 4.66,
  };

  // Interactive what-if cancellation savings toggle state
  const [simulatedCancelIds, setSimulatedCancelIds] = useState<string[]>([]);

  const activeSubs = useMemo(
    () => subscriptions.filter((s) => s.status === 'active'),
    [subscriptions],
  );
  const pausedSubs = useMemo(
    () => subscriptions.filter((s) => s.status === 'paused'),
    [subscriptions],
  );
  const cancelledSubs = useMemo(
    () => subscriptions.filter((s) => s.status === 'cancelled'),
    [subscriptions],
  );

  // Category breakdown (active subscriptions monthly equivalent)
  const categoryBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { name: string; monthly: number; yearly: number; color: string; count: number }
    >();

    for (const sub of activeSubs) {
      const meta = SUBSCRIPTION_CATEGORY_META[sub.category];
      const m = convertCurrency(
        getMonthlyEquivalent(
          sub.amount,
          sub.billingFrequency,
          sub.billingInterval,
        ),
        sub.currency,
        primaryCurrency,
        rates,
      );
      const y = convertCurrency(
        getYearlyEquivalent(
          sub.amount,
          sub.billingFrequency,
          sub.billingInterval,
        ),
        sub.currency,
        primaryCurrency,
        rates,
      );
      const entry = map.get(sub.category) ?? {
        name: meta.label,
        monthly: 0,
        yearly: 0,
        color: meta.color,
        count: 0,
      };
      entry.monthly = Number((entry.monthly + m).toFixed(2));
      entry.yearly = Number((entry.yearly + y).toFixed(2));
      entry.count += 1;
      map.set(sub.category, entry);
    }

    return Array.from(map.values()).sort((a, b) => b.monthly - a.monthly);
  }, [activeSubs, primaryCurrency, rates]);

  // Month-to-month comparison: Last 3 months actual paid vs. current + next 5 months projected
  const monthlyTimeline = useMemo(() => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const rows: Array<{
      month: string;
      actualPaid: number;
      projected: number;
    }> = [];

    for (let offset = -3; offset <= 4; offset += 1) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const yr = d.getFullYear();
      const mo = d.getMonth();
      const prefix = `${yr}-${pad(mo + 1)}`;
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        year: '2-digit',
      });

      const actualPaid = payments
        .filter((p) => p.paidDate.startsWith(prefix))
        .reduce(
          (sum, p) =>
            sum +
            getSubscriptionPaymentPrimaryAmount(p, primaryCurrency, rates),
          0,
        );

      let projected = 0;
      if (offset >= 0) {
        for (const sub of activeSubs) {
          const occ = getSubscriptionOccurrencesInMonth(sub, yr, mo);
          if (occ.length > 0) {
            projected +=
              occ.length *
              convertCurrency(sub.amount, sub.currency, primaryCurrency, rates);
          }
        }
      }

      rows.push({
        month: label,
        actualPaid: Number(actualPaid.toFixed(2)),
        projected: Number(projected.toFixed(2)),
      });
    }

    return rows;
  }, [payments, activeSubs, primaryCurrency, rates]);

  // Active vs Cancelled comparison + Most expensive subscriptions
  const { mostExpensive, cancelledAnnualSavings, simulatedAnnualSavings, totalMonthlyActive } =
    useMemo(() => {
      const ranked = activeSubs
        .map((sub) => ({
          sub,
          monthlyPrimary: convertCurrency(
            getMonthlyEquivalent(
              sub.amount,
              sub.billingFrequency,
              sub.billingInterval,
            ),
            sub.currency,
            primaryCurrency,
            rates,
          ),
          yearlyPrimary: convertCurrency(
            getYearlyEquivalent(
              sub.amount,
              sub.billingFrequency,
              sub.billingInterval,
            ),
            sub.currency,
            primaryCurrency,
            rates,
          ),
        }))
        .sort((a, b) => b.monthlyPrimary - a.monthlyPrimary);

      const cancelledYearly = cancelledSubs.reduce(
        (sum, sub) =>
          sum +
          convertCurrency(
            getYearlyEquivalent(
              sub.amount,
              sub.billingFrequency,
              sub.billingInterval,
            ),
            sub.currency,
            primaryCurrency,
            rates,
          ),
        0,
      );

      const simYearly = ranked
        .filter((item) => simulatedCancelIds.includes(item.sub.id))
        .reduce((sum, item) => sum + item.yearlyPrimary, 0);

      const monthlySum = ranked.reduce((sum, item) => sum + item.monthlyPrimary, 0);

      return {
        mostExpensive: ranked,
        cancelledAnnualSavings: Number(cancelledYearly.toFixed(2)),
        simulatedAnnualSavings: Number(simYearly.toFixed(2)),
        totalMonthlyActive: Number(monthlySum.toFixed(2)),
      };
    }, [activeSubs, cancelledSubs, simulatedCancelIds, primaryCurrency, rates]);

  const statusComparisonData = useMemo(() => {
    const calcAnnual = (list: Subscription[]) =>
      Number(
        list
          .reduce(
            (sum, s) =>
              sum +
              convertCurrency(
                getYearlyEquivalent(
                  s.amount,
                  s.billingFrequency,
                  s.billingInterval,
                ),
                s.currency,
                primaryCurrency,
                rates,
              ),
            0,
          )
          .toFixed(2),
      );

    return [
      {
        status: 'Active',
        annualCost: calcAnnual(activeSubs),
        count: activeSubs.length,
        color: '#10B981',
      },
      {
        status: 'Paused',
        annualCost: calcAnnual(pausedSubs),
        count: pausedSubs.length,
        color: '#F59E0B',
      },
      {
        status: 'Cancelled (Saved)',
        annualCost: calcAnnual(cancelledSubs),
        count: cancelledSubs.length,
        color: '#06B6D4',
      },
    ];
  }, [activeSubs, pausedSubs, cancelledSubs, primaryCurrency, rates]);

  const toggleSimulate = (id: string) => {
    setSimulatedCancelIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  if (subscriptions.length === 0) {
    return (
      <div className="rounded-3xl glass-card p-10 text-center space-y-2">
        <TrendingUp className="w-8 h-8 text-emerald-500 mx-auto" />
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          No subscription analytics yet
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Add your active or cancelled subscriptions to inspect monthly vs. annual projections, category splits, and annual savings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Monthly Actual Paid vs Projected */}
        <div className="rounded-3xl glass-card p-5 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Monthly Recurring & Payment Trend
            </h3>
            <p className="text-xs text-slate-500">
              Confirmed payments vs. projected upcoming renewals ({primaryCurrency})
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTimeline} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={GLASS_TOOLTIP_STYLE}
                  formatter={(value, name) => [
                    formatMoney(Number(value ?? 0), primaryCurrency),
                    name === 'actualPaid' ? 'Paid' : 'Projected',
                  ]}
                />
                <Legend
                  wrapperStyle={{ fontSize: '11px' }}
                  formatter={(value) => (value === 'actualPaid' ? 'Confirmed Paid' : 'Projected Due')}
                />
                <Bar dataKey="actualPaid" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                <Bar dataKey="projected" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="rounded-3xl glass-card p-5 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Monthly Cost by Category
            </h3>
            <p className="text-xs text-slate-500">
              Active monthly equivalent breakdown
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-500">
              No active subscriptions to break down by category.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="monthly"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={GLASS_TOOLTIP_STYLE}
                      formatter={(val) => formatMoney(Number(val ?? 0), primaryCurrency)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto overscroll-contain pr-1">
                {categoryBreakdown.map((item) => {
                  const pct =
                    totalMonthlyActive > 0
                      ? Math.round((item.monthly / totalMonthlyActive) * 100)
                      : 0;
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-2 text-xs rounded-xl glass-subtle px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate text-slate-700 dark:text-slate-200 font-medium">
                          {item.name}
                        </span>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {formatMoney(item.monthly, primaryCurrency)}
                        </div>
                        <div className="text-[10px] text-slate-400">{pct}%</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Active vs Cancelled, Most Expensive, Savings Calculator */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Active vs Cancelled Summary */}
        <div className="rounded-3xl glass-card p-5 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Active vs. Cancelled (Annual)
            </h3>
            <p className="text-xs text-slate-500">
              Yearly commitment vs. annual savings
            </p>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusComparisonData} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="status" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={GLASS_TOOLTIP_STYLE}
                  formatter={(v) => formatMoney(Number(v ?? 0), primaryCurrency)}
                />
                <Bar dataKey="annualCost" radius={[6, 6, 0, 0]}>
                  {statusComparisonData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-2xl glass-subtle p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <PiggyBank className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Saved from cancelled plans</span>
            </div>
            <span className="text-sm font-mono font-bold text-cyan-400 tabular-nums">
              {formatMoney(cancelledAnnualSavings, primaryCurrency)}/yr
            </span>
          </div>
        </div>

        {/* Most Expensive Subscriptions */}
        <div className="rounded-3xl glass-card p-5 space-y-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Highest Cost Subscriptions
            </h3>
            <p className="text-xs text-slate-500">
              Ranked by monthly equivalent
            </p>
          </div>

          {mostExpensive.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No active subscriptions.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto overscroll-contain pr-1">
              {mostExpensive.slice(0, 6).map(({ sub, monthlyPrimary, yearlyPrimary }) => {
                const cat = SUBSCRIPTION_CATEGORY_META[sub.category];
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onViewDetail(sub)}
                    className="w-full rounded-2xl glass-subtle p-3 flex items-center justify-between gap-3 hover:border-emerald-500/40 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-bold shrink-0"
                        style={{
                          backgroundColor: `${cat.color}22`,
                          color: cat.color,
                        }}
                      >
                        {getProviderInitials(sub.provider, sub.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {sub.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {formatFrequencyLabel(
                            sub.billingFrequency,
                            sub.billingInterval,
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {formatMoney(monthlyPrimary, primaryCurrency)}/mo
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {formatMoney(yearlyPrimary, primaryCurrency)}/yr
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive Potential Annual Savings Estimator */}
        <div className="rounded-3xl glass-card p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-500" />
                Savings Simulator
              </h3>
              <p className="text-xs text-slate-500">
                Select plans to estimate annual savings
              </p>
            </div>
          </div>

          <div className="rounded-2xl glass-card-hero p-3.5 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-300">
              Projected annual savings
            </span>
            <span className="text-base font-mono font-bold text-emerald-500 tabular-nums">
              {formatMoney(simulatedAnnualSavings, primaryCurrency)}
            </span>
          </div>

          {mostExpensive.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              Add active subscriptions to simulate savings.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto overscroll-contain pr-1">
              {mostExpensive.map(({ sub, yearlyPrimary }) => {
                const checked = simulatedCancelIds.includes(sub.id);
                return (
                  <label
                    key={sub.id}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-emerald-500/15 border border-emerald-500/35'
                        : 'glass-subtle'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSimulate(sub.id)}
                        className="w-3.5 h-3.5 rounded accent-emerald-500 shrink-0"
                      />
                      <span className="truncate text-slate-800 dark:text-slate-200 font-medium">
                        {sub.name}
                      </span>
                    </div>
                    <span className="font-mono text-emerald-500 tabular-nums shrink-0">
                      +{formatMoney(yearlyPrimary, primaryCurrency)}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
