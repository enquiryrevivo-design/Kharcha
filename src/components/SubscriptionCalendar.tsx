import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  SUBSCRIPTION_CATEGORY_META,
  Subscription,
  SubscriptionPayment,
} from '../types/finance';
import { convertCurrency, formatMoney } from '../lib/currency';
import { formatDateDisplay, toLocalDateInput } from '../lib/dateUtils';
import {
  formatFrequencyLabel,
  getDaysUntilDate,
  getSubscriptionOccurrencesInMonth,
  getSubscriptionPaymentPrimaryAmount,
} from '../lib/subscriptions';

interface SubscriptionCalendarProps {
  subscriptions: Subscription[];
  payments: SubscriptionPayment[];
  onViewDetail: (sub: Subscription) => void;
  onMarkPaid: (sub: Subscription) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const SubscriptionCalendar: React.FC<SubscriptionCalendarProps> = ({
  subscriptions,
  payments,
  onViewDetail,
  onMarkPaid,
}) => {
  const { preferences } = useFinance();
  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const dateFormat = preferences?.dateFormat ?? 'DD/MM/YYYY';
  const rates = preferences?.exchangeRates ?? {
    AED: 1,
    INR: 0.04376,
    USD: 3.6725,
    EUR: 3.98,
    GBP: 4.66,
  };

  const todayStr = toLocalDateInput();
  const [cursorDate, setCursorDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const viewYear = cursorDate.getFullYear();
  const viewMonth = cursorDate.getMonth();

  const monthLabel = cursorDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const { dayCells, scheduledByDay, paidByDay, monthScheduledTotal } = useMemo(() => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const firstWeekday = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7; // Mon=0..Sun=6

    const scheduledMap = new Map<string, Subscription[]>();
    let monthTotal = 0;

    for (const sub of subscriptions) {
      if (sub.status !== 'active') continue;
      const occurrences = getSubscriptionOccurrencesInMonth(sub, viewYear, viewMonth);
      for (const dateKey of occurrences) {
        const list = scheduledMap.get(dateKey) ?? [];
        list.push(sub);
        scheduledMap.set(dateKey, list);
        monthTotal += convertCurrency(
          sub.amount,
          sub.currency,
          primaryCurrency,
          rates,
        );
      }
    }

    const paidMap = new Map<string, SubscriptionPayment[]>();
    const monthPrefix = `${viewYear}-${pad(viewMonth + 1)}`;
    for (const p of payments) {
      if (!p.paidDate.startsWith(monthPrefix)) continue;
      const list = paidMap.get(p.paidDate) ?? [];
      list.push(p);
      paidMap.set(p.paidDate, list);
    }

    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({
        dateStr: `${monthPrefix}-${pad(day)}`,
        dayNum: day,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dateStr: null, dayNum: null });
    }

    return {
      dayCells: cells,
      scheduledByDay: scheduledMap,
      paidByDay: paidMap,
      monthScheduledTotal: Number(monthTotal.toFixed(2)),
    };
  }, [subscriptions, payments, viewYear, viewMonth, primaryCurrency, rates]);

  // Upcoming 7-Day Payment Summary
  const upcoming7Days = useMemo(() => {
    const items = subscriptions
      .filter((s) => s.status === 'active')
      .map((s) => ({
        sub: s,
        daysUntil: getDaysUntilDate(s.nextBillingDate, todayStr),
        primaryAmount: convertCurrency(
          s.amount,
          s.currency,
          primaryCurrency,
          rates,
        ),
      }))
      .filter((x) => x.daysUntil >= 0 && x.daysUntil <= 7)
      .sort((a, b) => a.daysUntil - b.daysUntil);

    const total = items.reduce((sum, x) => sum + x.primaryAmount, 0);
    return { items, total: Number(total.toFixed(2)) };
  }, [subscriptions, todayStr, primaryCurrency, rates]);

  const selectedScheduled = scheduledByDay.get(selectedDate) ?? [];
  const selectedPaid = paidByDay.get(selectedDate) ?? [];
  const selectedTotalPrimary = selectedScheduled.reduce(
    (sum, s) => sum + convertCurrency(s.amount, s.currency, primaryCurrency, rates),
    0,
  );

  const shiftMonth = (delta: number) => {
    setCursorDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="space-y-5">
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Monthly Calendar Grid */}
        <div className="lg:col-span-2 rounded-3xl glass-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-emerald-500" />
                {monthLabel}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Expected recurring this month:{' '}
                <strong className="font-mono text-emerald-500">
                  {formatMoney(monthScheduledTotal, primaryCurrency)}
                </strong>
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="min-w-[38px] min-h-[38px] rounded-xl glass-subtle flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-emerald-500/40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCursorDate(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDate(todayStr);
                }}
                className="min-h-[38px] rounded-xl glass-subtle px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="min-w-[38px] min-h-[38px] rounded-xl glass-subtle flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-emerald-500/40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 py-1.5"
              >
                {wd}
              </div>
            ))}

            {dayCells.map((cell, idx) => {
              if (!cell.dateStr || cell.dayNum === null) {
                return <div key={`empty-${idx}`} className="min-h-[68px] sm:min-h-[78px]" />;
              }

              const daySubs = scheduledByDay.get(cell.dateStr) ?? [];
              const dayPays = paidByDay.get(cell.dateStr) ?? [];
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;
              const hasOverdue = daySubs.some(
                (s) => s.nextBillingDate < todayStr && cell.dateStr === s.nextBillingDate,
              );
              const dayTotal = daySubs.reduce(
                (sum, s) =>
                  sum + convertCurrency(s.amount, s.currency, primaryCurrency, rates),
                0,
              );

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr!)}
                  className={`min-h-[68px] sm:min-h-[78px] rounded-2xl p-1.5 sm:p-2 flex flex-col justify-between text-left transition-all cursor-pointer border ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/15 shadow-sm'
                      : isToday
                        ? 'border-emerald-500/40 glass-subtle'
                        : daySubs.length > 0
                          ? 'border-white/[0.1] glass-subtle hover:border-emerald-500/35'
                          : 'border-transparent hover:bg-slate-200/40 dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isToday
                          ? 'font-bold text-emerald-500'
                          : 'font-medium text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {cell.dayNum}
                    </span>

                    <div className="flex items-center gap-1">
                      {daySubs.length > 0 && (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            hasOverdue ? 'bg-rose-500' : 'bg-emerald-500'
                          }`}
                        />
                      )}
                      {dayPays.length > 0 && (
                        <span className="w-2 h-2 rounded-full bg-cyan-400" />
                      )}
                    </div>
                  </div>

                  {daySubs.length > 0 ? (
                    <div className="space-y-0.5 w-full overflow-hidden">
                      <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate font-medium hidden sm:block">
                        {daySubs[0].name}
                        {daySubs.length > 1 ? ` +${daySubs.length - 1}` : ''}
                      </div>
                      <div className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 truncate tabular-nums">
                        {formatMoney(dayTotal, primaryCurrency, { compact: true })}
                      </div>
                    </div>
                  ) : dayPays.length > 0 ? (
                    <div className="text-[10px] text-cyan-400 font-medium truncate">
                      {dayPays.length} paid
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Upcoming Renewal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> Overdue Renewal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400" /> Confirmed Payment
            </span>
          </div>
        </div>

        {/* Right Column: Day Inspector & Upcoming 7-Day Summary */}
        <div className="space-y-5">
          {/* Selected Day Inspector */}
          <div className="rounded-3xl glass-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {formatDateDisplay(selectedDate, dateFormat)}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedScheduled.length} scheduled · {selectedPaid.length} paid
                </p>
              </div>
              {selectedTotalPrimary > 0 && (
                <div className="text-sm font-mono font-bold text-emerald-500 tabular-nums">
                  {formatMoney(selectedTotalPrimary, primaryCurrency)}
                </div>
              )}
            </div>

            {selectedScheduled.length === 0 && selectedPaid.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center rounded-2xl glass-subtle">
                No subscriptions due or paid on this date.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto overscroll-contain pr-1">
                {selectedScheduled.map((sub) => {
                  const cat = SUBSCRIPTION_CATEGORY_META[sub.category];
                  return (
                    <div
                      key={sub.id}
                      className="rounded-2xl glass-subtle p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onViewDetail(sub)}
                          className="text-left min-w-0 cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate hover:text-emerald-400 transition-colors">
                            {sub.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {cat.label} ·{' '}
                            {formatFrequencyLabel(
                              sub.billingFrequency,
                              sub.billingInterval,
                            )}
                          </div>
                        </button>
                        <div className="text-xs font-mono font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                          {formatMoney(sub.amount, sub.currency)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onMarkPaid(sub)}
                          className="flex-1 min-h-[32px] rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                        >
                          Mark Paid
                        </button>
                        <button
                          type="button"
                          onClick={() => onViewDetail(sub)}
                          className="min-h-[32px] rounded-xl glass-subtle px-2.5 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  );
                })}

                {selectedPaid.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-cyan-500/25 bg-cyan-500/[0.06] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="truncate">{p.subscriptionName}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Paid for cycle {formatDateDisplay(p.billingPeriod, dateFormat)}
                      </div>
                    </div>
                    <div className="text-xs font-mono font-semibold text-cyan-400 tabular-nums shrink-0">
                      {formatMoney(
                        getSubscriptionPaymentPrimaryAmount(
                          p,
                          primaryCurrency,
                          rates,
                        ),
                        primaryCurrency,
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming 7-Day Payment Summary */}
          <div className="rounded-3xl glass-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-500" />
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Upcoming 7 Days
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-500 tabular-nums">
                {formatMoney(upcoming7Days.total, primaryCurrency)}
              </span>
            </div>

            {upcoming7Days.items.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center">
                No active renewals due within the next 7 days.
              </p>
            ) : (
              <div className="space-y-2">
                {upcoming7Days.items.map(({ sub, daysUntil }) => (
                  <div
                    key={sub.id}
                    className="rounded-2xl glass-subtle px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onViewDetail(sub)}
                      className="min-w-0 text-left cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {sub.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {daysUntil === 0
                          ? 'Due today'
                          : daysUntil === 1
                            ? 'Tomorrow'
                            : `In ${daysUntil} days`}{' '}
                        · {formatDateDisplay(sub.nextBillingDate, dateFormat)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkPaid(sub)}
                      className="shrink-0 min-h-[32px] rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-2.5 text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25 tabular-nums cursor-pointer"
                    >
                      {formatMoney(sub.amount, sub.currency)}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
