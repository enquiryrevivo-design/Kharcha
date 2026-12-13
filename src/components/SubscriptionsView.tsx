import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Ban,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  CreditCard,
  Edit2,
  Eye,
  Info,
  Pause,
  Play,
  Plus,
  Repeat,
  Search,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  PAYMENT_METHOD_LABELS,
  SUBSCRIPTION_CATEGORY_META,
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
  Transaction,
} from '../types/finance';
import { convertCurrency, formatMoney } from '../lib/currency';
import { formatDateDisplay, toLocalDateInput } from '../lib/dateUtils';
import {
  formatFrequencyLabel,
  getDaysUntilDate,
  getMonthlyEquivalent,
  getProviderInitials,
  getYearlyEquivalent,
} from '../lib/subscriptions';
import { ConfirmModal } from './BrandMark';
import { SubscriptionModal } from './SubscriptionModal';
import { SubscriptionPaymentModal } from './SubscriptionPaymentModal';
import { SubscriptionCancelModal } from './SubscriptionCancelModal';
import { SubscriptionDetailModal } from './SubscriptionDetailModal';
import { SubscriptionCalendar } from './SubscriptionCalendar';
import { SubscriptionAnalytics } from './SubscriptionAnalytics';
import { AnimatedMoney, triggerRipple } from './MotionPrimitives';

type SubscriptionTab = 'subscriptions' | 'calendar' | 'analytics' | 'reminders';

interface SubscriptionsViewProps {
  onEditTransaction: (tx: Transaction) => void;
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  onEditTransaction,
}) => {
  const {
    preferences,
    wallets,
    subscriptions,
    subscriptionPayments,
    updateSubscriptionStatus,
    deleteSubscription,
    showToast,
  } = useFinance();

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

  const [activeTab, setActiveTab] = useState<SubscriptionTab>('subscriptions');
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SubscriptionCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | SubscriptionStatus>('all');
  const [sortBy, setSortBy] = useState<'next_billing' | 'cost_desc' | 'cost_asc' | 'name'>(
    'next_billing',
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [payingSub, setPayingSub] = useState<Subscription | null>(null);
  const [cancellingSub, setCancellingSub] = useState<Subscription | null>(null);
  const [detailSub, setDetailSub] = useState<Subscription | null>(null);
  const [deletingSub, setDeletingSub] = useState<Subscription | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported',
  );

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );

  // Dashboard Metrics computed strictly from saved subscription records
  const dashboardMetrics = useMemo(() => {
    let activeCount = 0;
    let pausedCount = 0;
    let cancelledCount = 0;
    let monthlyTotal = 0;
    let yearlyTotal = 0;
    let upcoming7Count = 0;
    let upcoming7Total = 0;
    let overdueCount = 0;
    let overdueTotal = 0;
    let cancelledAnnualSavings = 0;

    const byCategory = new Map<
      SubscriptionCategory,
      { label: string; monthly: number; color: string; count: number }
    >();

    for (const sub of subscriptions) {
      const mEq = convertCurrency(
        getMonthlyEquivalent(
          sub.amount,
          sub.billingFrequency,
          sub.billingInterval,
        ),
        sub.currency,
        primaryCurrency,
        rates,
      );
      const yEq = convertCurrency(
        getYearlyEquivalent(
          sub.amount,
          sub.billingFrequency,
          sub.billingInterval,
        ),
        sub.currency,
        primaryCurrency,
        rates,
      );
      const amountPrimary = convertCurrency(
        sub.amount,
        sub.currency,
        primaryCurrency,
        rates,
      );

      if (sub.status === 'active') {
        activeCount += 1;
        monthlyTotal += mEq;
        yearlyTotal += yEq;

        const daysUntil = getDaysUntilDate(sub.nextBillingDate, todayStr);
        if (daysUntil < 0) {
          overdueCount += 1;
          overdueTotal += amountPrimary;
        } else if (daysUntil <= 7) {
          upcoming7Count += 1;
          upcoming7Total += amountPrimary;
        }

        const catMeta = SUBSCRIPTION_CATEGORY_META[sub.category];
        const prev = byCategory.get(sub.category) ?? {
          label: catMeta.label,
          monthly: 0,
          color: catMeta.color,
          count: 0,
        };
        prev.monthly = Number((prev.monthly + mEq).toFixed(2));
        prev.count += 1;
        byCategory.set(sub.category, prev);
      } else if (sub.status === 'paused') {
        pausedCount += 1;
      } else if (sub.status === 'cancelled') {
        cancelledCount += 1;
        cancelledAnnualSavings += yEq;
      }
    }

    return {
      activeCount,
      pausedCount,
      cancelledCount,
      monthlyTotal: Number(monthlyTotal.toFixed(2)),
      yearlyTotal: Number(yearlyTotal.toFixed(2)),
      upcoming7Count,
      upcoming7Total: Number(upcoming7Total.toFixed(2)),
      overdueCount,
      overdueTotal: Number(overdueTotal.toFixed(2)),
      cancelledAnnualSavings: Number(cancelledAnnualSavings.toFixed(2)),
      categoryBreakdown: Array.from(byCategory.values()).sort(
        (a, b) => b.monthly - a.monthly,
      ),
    };
  }, [subscriptions, primaryCurrency, rates, todayStr]);

  // Filtered & sorted list
  const filteredSubscriptions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = subscriptions.filter((sub) => {
      if (categoryFilter !== 'all' && sub.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && sub.status !== statusFilter) return false;
      if (q) {
        const hay = `${sub.name} ${sub.provider} ${SUBSCRIPTION_CATEGORY_META[sub.category].label} ${sub.paymentNickname || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'cost_desc') {
        return (
          convertCurrency(
            getMonthlyEquivalent(b.amount, b.billingFrequency, b.billingInterval),
            b.currency,
            primaryCurrency,
            rates,
          ) -
          convertCurrency(
            getMonthlyEquivalent(a.amount, a.billingFrequency, a.billingInterval),
            a.currency,
            primaryCurrency,
            rates,
          )
        );
      }
      if (sortBy === 'cost_asc') {
        return (
          convertCurrency(
            getMonthlyEquivalent(a.amount, a.billingFrequency, a.billingInterval),
            a.currency,
            primaryCurrency,
            rates,
          ) -
          convertCurrency(
            getMonthlyEquivalent(b.amount, b.billingFrequency, b.billingInterval),
            b.currency,
            primaryCurrency,
            rates,
          )
        );
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      return a.nextBillingDate.localeCompare(b.nextBillingDate);
    });

    return list;
  }, [
    subscriptions,
    searchText,
    categoryFilter,
    statusFilter,
    sortBy,
    primaryCurrency,
    rates,
  ]);

  // Smart reminder list (for Reminders tab)
  const reminderItems = useMemo(() => {
    return subscriptions
      .filter((s) => s.status === 'active')
      .map((s) => {
        const daysUntil = getDaysUntilDate(s.nextBillingDate, todayStr);
        const triggers: string[] = [];
        if (s.reminderSettings.sevenDaysBefore) triggers.push('7d');
        if (s.reminderSettings.threeDaysBefore) triggers.push('3d');
        if (s.reminderSettings.oneDayBefore) triggers.push('1d');
        if (s.reminderSettings.onBillingDate) triggers.push('Same day');

        const isDueAlert =
          daysUntil < 0 ||
          (daysUntil === 0 && s.reminderSettings.onBillingDate) ||
          (daysUntil === 1 && s.reminderSettings.oneDayBefore) ||
          (daysUntil <= 3 && daysUntil > 1 && s.reminderSettings.threeDaysBefore) ||
          (daysUntil <= 7 && daysUntil > 3 && s.reminderSettings.sevenDaysBefore);

        return { sub: s, daysUntil, triggers, isDueAlert };
      })
      .sort((a, b) => a.daysUntil - b.daysUntil);
  }, [subscriptions, todayStr]);

  // Trigger optional in-session browser notifications while app is open
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    for (const item of reminderItems) {
      if (!item.isDueAlert || !item.sub.reminderSettings.browserNotifications) continue;
      const seenKey = `kharcha_sub_notif_${item.sub.id}_${todayStr}`;
      try {
        if (sessionStorage.getItem(seenKey)) continue;
        sessionStorage.setItem(seenKey, '1');
        const label =
          item.daysUntil < 0
            ? `Overdue: ${item.sub.name}`
            : item.daysUntil === 0
              ? `Due today: ${item.sub.name}`
              : `Upcoming renewal: ${item.sub.name}`;
        new Notification(label, {
          body: `${formatMoney(item.sub.amount, item.sub.currency)} (${item.sub.nextBillingDate})`,
        });
      } catch {
        // Ignore if notification constructor blocked in iframe
      }
    }
  }, [reminderItems, todayStr]);

  const handleRequestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Browser notifications are not supported on this device.', 'info');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
      if (perm === 'granted') {
        showToast('Browser alerts enabled while KHARCHA is open.');
      } else {
        showToast('Browser permission declined. In-app alerts remain active.', 'info');
      }
    } catch {
      showToast('Unable to request browser permission.', 'error');
    }
  };

  const handleTogglePause = (sub: Subscription) => {
    const nextStatus: SubscriptionStatus =
      sub.status === 'paused' ? 'active' : 'paused';
    void updateSubscriptionStatus(sub.id, nextStatus);
  };

  const handleConfirmDelete = async () => {
    if (!deletingSub || deleting) return;
    setDeleting(true);
    try {
      await deleteSubscription(deletingSub.id);
      if (detailSub?.id === deletingSub.id) setDetailSub(null);
      setDeletingSub(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Subscriptions
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track memberships, renewal dates, and manual expense confirmations ·{' '}
            <span className="font-mono font-medium text-emerald-500 tabular-nums">
              {dashboardMetrics.activeCount} active
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            setEditingSub(null);
            setFormOpen(true);
          }}
          className="ripple-surface btn-emerald-glow min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-950 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Subscription
        </button>
      </div>

      {/* Dashboard KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl glass-card p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active</div>
          <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {dashboardMetrics.activeCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {dashboardMetrics.pausedCount} paused
          </div>
        </div>

        <div className="rounded-2xl glass-card-hero p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Monthly Cost</div>
          <div className="text-xl font-mono font-bold text-emerald-500 mt-1 tabular-nums">
            <AnimatedMoney
              value={dashboardMetrics.monthlyTotal}
              currency={primaryCurrency}
            />
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Normalized monthly eq.
          </div>
        </div>

        <div className="rounded-2xl glass-card p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Yearly Cost</div>
          <div className="text-xl font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            <AnimatedMoney
              value={dashboardMetrics.yearlyTotal}
              currency={primaryCurrency}
            />
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Projected 12 months
          </div>
        </div>

        <div className="rounded-2xl glass-card p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Upcoming 7d</div>
          <div className="text-xl font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {formatMoney(dashboardMetrics.upcoming7Total, primaryCurrency)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {dashboardMetrics.upcoming7Count} payment
            {dashboardMetrics.upcoming7Count === 1 ? '' : 's'}
          </div>
        </div>

        <div
          className={`rounded-2xl p-4 ${
            dashboardMetrics.overdueCount > 0
              ? 'border border-rose-500/35 bg-rose-500/[0.08]'
              : 'glass-card'
          }`}
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">Overdue</div>
          <div
            className={`text-xl font-mono font-bold mt-1 tabular-nums ${
              dashboardMetrics.overdueCount > 0
                ? 'text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatMoney(dashboardMetrics.overdueTotal, primaryCurrency)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {dashboardMetrics.overdueCount} awaiting confirmation
          </div>
        </div>

        <div className="rounded-2xl glass-card p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Cancelled</div>
          <div className="text-xl font-mono font-bold text-cyan-400 mt-1 tabular-nums">
            {dashboardMetrics.cancelledCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {formatMoney(dashboardMetrics.cancelledAnnualSavings, primaryCurrency)}/yr saved
          </div>
        </div>
      </div>

      {/* Category Spending Summary Strip */}
      {dashboardMetrics.categoryBreakdown.length > 0 && (
        <div className="rounded-2xl glass-card p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Active Spending by Category (Monthly Equivalent)
            </span>
            <span className="font-mono text-slate-400 tabular-nums">
              {formatMoney(dashboardMetrics.monthlyTotal, primaryCurrency)} / mo
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200/60 dark:bg-white/[0.06] overflow-hidden flex">
            {dashboardMetrics.categoryBreakdown.map((item) => {
              const pct =
                dashboardMetrics.monthlyTotal > 0
                  ? (item.monthly / dashboardMetrics.monthlyTotal) * 100
                  : 0;
              return (
                <div
                  key={item.label}
                  style={{
                    width: `${Math.max(pct, 2)}%`,
                    backgroundColor: item.color,
                  }}
                  title={`${item.label}: ${formatMoney(item.monthly, primaryCurrency)}`}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {dashboardMetrics.categoryBreakdown.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5 tabular-nums">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  {item.label}
                </span>
                <span className="font-mono">
                  {formatMoney(item.monthly, primaryCurrency)}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'subscriptions', label: 'All Subscriptions', icon: Repeat },
            { id: 'calendar', label: 'Payment Calendar', icon: Calendar },
            { id: 'analytics', label: 'Analytics & Savings', icon: BarChart3 },
            { id: 'reminders', label: 'Smart Reminders', icon: Bell },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-semibold'
                  : 'glass-subtle text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-500' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Subscriptions List */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-4">
          {/* Search, Filter & Sort Toolbar */}
          <div className="rounded-2xl glass-card p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search name, provider, card..."
                className="w-full min-h-[42px] rounded-xl glass-subtle pl-10 pr-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'all' | SubscriptionCategory)
              }
              aria-label="Filter by category"
              className="min-h-[42px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">All Categories</option>
              {Object.entries(SUBSCRIPTION_CATEGORY_META).map(([k, meta]) => (
                <option key={k} value={k}>
                  {meta.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | SubscriptionStatus)
              }
              aria-label="Filter by status"
              className="min-h-[42px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort subscriptions"
                className="flex-1 min-h-[42px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="next_billing">Next Renewal Date</option>
                <option value="cost_desc">Highest Monthly Cost</option>
                <option value="cost_asc">Lowest Monthly Cost</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>
          </div>

          {filteredSubscriptions.length === 0 ? (
            <div className="rounded-3xl glass-card p-10 text-center space-y-3">
              <Repeat className="w-8 h-8 text-emerald-500 mx-auto" />
              <div className="space-y-1">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {subscriptions.length === 0
                    ? 'No subscriptions tracked yet'
                    : 'No subscriptions match your filters'}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {subscriptions.length === 0
                    ? 'Add streaming, mobile plans, cloud storage, AI tools, or gym memberships to track costs and upcoming renewals.'
                    : 'Try adjusting your search or filter selections.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingSub(null);
                  setFormOpen(true);
                }}
                className="btn-emerald-glow inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-950 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Subscription
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredSubscriptions.map((sub) => {
                const catMeta = SUBSCRIPTION_CATEGORY_META[sub.category];
                const daysUntil = getDaysUntilDate(sub.nextBillingDate, todayStr);
                const isOverdue = sub.status === 'active' && daysUntil < 0;
                const isDueToday = sub.status === 'active' && daysUntil === 0;
                const monthlyEq = convertCurrency(
                  getMonthlyEquivalent(
                    sub.amount,
                    sub.billingFrequency,
                    sub.billingInterval,
                  ),
                  sub.currency,
                  primaryCurrency,
                  rates,
                );
                const walletName = walletMap.get(sub.walletId)?.name || 'Wallet';

                return (
                  <div
                    key={sub.id}
                    className={`rounded-3xl glass-card p-5 flex flex-col justify-between gap-4 transition-all ${
                      sub.status === 'cancelled'
                        ? 'opacity-75'
                        : isOverdue
                          ? 'border border-rose-500/35'
                          : 'hover:border-emerald-500/30'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setDetailSub(sub)}
                          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                        >
                          <div
                            className="w-11 h-11 rounded-2xl flex items-center justify-center font-display font-bold text-sm shrink-0"
                            style={{
                              backgroundColor: `${catMeta.color}20`,
                              border: `1px solid ${catMeta.color}45`,
                              boxShadow: `0 0 18px -6px ${catMeta.color}88`,
                              color: catMeta.color,
                            }}
                          >
                            {getProviderInitials(sub.provider, sub.name)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate hover:text-emerald-400 transition-colors">
                              {sub.name}
                            </h3>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {sub.provider} · {catMeta.label}
                            </div>
                          </div>
                        </button>

                        <div className="text-right shrink-0">
                          <div className="text-base font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {formatMoney(sub.amount, sub.currency)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatFrequencyLabel(
                              sub.billingFrequency,
                              sub.billingInterval,
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Metadata & Status Row */}
                      <div className="rounded-2xl glass-subtle p-3 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">
                            {sub.status === 'cancelled' ? 'Cancelled' : 'Next Billing'}
                          </span>
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              sub.status === 'cancelled'
                                ? 'text-slate-400'
                                : isOverdue
                                  ? 'text-rose-400'
                                  : isDueToday
                                    ? 'text-amber-400'
                                    : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {sub.status === 'cancelled'
                              ? formatDateDisplay(
                                  sub.cancellationDate || sub.nextBillingDate,
                                  dateFormat,
                                )
                              : formatDateDisplay(sub.nextBillingDate, dateFormat)}
                            {sub.status === 'active' && (
                              <span className="font-sans font-normal text-[11px] ml-1.5">
                                {isOverdue
                                  ? `(${Math.abs(daysUntil)}d overdue)`
                                  : isDueToday
                                    ? '(Today)'
                                    : `(in ${daysUntil}d)`}
                              </span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Payment</span>
                          <span className="text-slate-700 dark:text-slate-200 truncate text-right">
                            {walletName} · {PAYMENT_METHOD_LABELS[sub.paymentMethod]}
                            {sub.paymentNickname ? ` (${sub.paymentNickname})` : ''}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Status & Monthly Eq.</span>
                          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                            <span
                              className={`font-sans font-semibold mr-2 ${
                                sub.status === 'active'
                                  ? isOverdue
                                    ? 'text-rose-400'
                                    : 'text-emerald-400'
                                  : sub.status === 'paused'
                                    ? 'text-amber-400'
                                    : 'text-slate-400'
                              }`}
                            >
                              {isOverdue
                                ? 'Overdue'
                                : sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                            </span>
                            · {formatMoney(monthlyEq, primaryCurrency)}/mo
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions Footer */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {sub.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => setPayingSub(sub)}
                          className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 whitespace-nowrap cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Paid
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDetailSub(sub)}
                        aria-label="View subscription details"
                        className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl glass-subtle px-2.5 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="sm:hidden lg:inline">Details</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingSub(sub);
                          setFormOpen(true);
                        }}
                        aria-label="Edit subscription"
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl glass-subtle text-slate-500 hover:text-emerald-500 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {sub.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleTogglePause(sub)}
                          aria-label={
                            sub.status === 'paused'
                              ? 'Resume subscription'
                              : 'Pause subscription'
                          }
                          title={sub.status === 'paused' ? 'Resume' : 'Pause'}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl glass-subtle text-slate-500 hover:text-amber-500 cursor-pointer"
                        >
                          {sub.status === 'paused' ? (
                            <Play className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Pause className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}

                      {sub.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => setCancellingSub(sub)}
                          aria-label="Cancel subscription"
                          title="Mark Cancelled"
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl glass-subtle text-slate-500 hover:text-rose-500 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeletingSub(sub)}
                        aria-label="Delete subscription"
                        title="Delete"
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl glass-subtle text-slate-500 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Payment Calendar */}
      {activeTab === 'calendar' && (
        <SubscriptionCalendar
          subscriptions={subscriptions}
          payments={subscriptionPayments}
          onViewDetail={(sub) => setDetailSub(sub)}
          onMarkPaid={(sub) => setPayingSub(sub)}
        />
      )}

      {/* TAB 3: Analytics & Savings */}
      {activeTab === 'analytics' && (
        <SubscriptionAnalytics
          subscriptions={subscriptions}
          payments={subscriptionPayments}
          onViewDetail={(sub) => setDetailSub(sub)}
        />
      )}

      {/* TAB 4: Smart Reminders */}
      {activeTab === 'reminders' && (
        <div className="space-y-4">
          <div className="rounded-3xl glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-500" />
                Browser & In-App Renewal Reminders
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                <span>
                  In-app alerts appear automatically in KHARCHA&apos;s Alerts panel while open. Browser notifications depend on device permissions and are not guaranteed when the app is closed.
                </span>
              </p>
            </div>

            <div className="shrink-0">
              {notifPermission === 'granted' ? (
                <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Browser Alerts Enabled
                </div>
              ) : notifPermission === 'unsupported' ? (
                <div className="text-xs text-slate-400">
                  Browser notifications unavailable on this browser
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleRequestBrowserPermission()}
                  className="btn-emerald-glow min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold text-slate-950 whitespace-nowrap cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {notifPermission === 'denied'
                    ? 'Notifications Blocked (Check Browser Settings)'
                    : 'Enable Browser Notifications'}
                </button>
              )}
            </div>
          </div>

          {reminderItems.length === 0 ? (
            <div className="rounded-3xl glass-card p-8 text-center text-xs text-slate-500">
              No active subscriptions with scheduled reminders.
            </div>
          ) : (
            <div className="rounded-3xl glass-card divide-y divide-slate-200/60 dark:divide-white/[0.06] overflow-hidden">
              {reminderItems.map(({ sub, daysUntil, triggers, isDueAlert }) => (
                <div
                  key={sub.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        daysUntil < 0
                          ? 'bg-rose-500/15 text-rose-400'
                          : isDueAlert
                            ? 'bg-amber-500/15 text-amber-400'
                            : 'bg-emerald-500/15 text-emerald-400'
                      }`}
                    >
                      {daysUntil < 0 ? (
                        <AlertCircle className="w-4 h-4" />
                      ) : (
                        <CreditCard className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {sub.name}{' '}
                        <span className="font-mono text-xs text-slate-400 ml-1 tabular-nums">
                          {formatMoney(sub.amount, sub.currency)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {daysUntil < 0
                          ? `Overdue by ${Math.abs(daysUntil)} day${Math.abs(daysUntil) === 1 ? '' : 's'}`
                          : daysUntil === 0
                            ? 'Due today'
                            : `Due in ${daysUntil} day${daysUntil === 1 ? '' : 's'}`}{' '}
                        ({formatDateDisplay(sub.nextBillingDate, dateFormat)}) · Reminders:{' '}
                        {triggers.length > 0 ? triggers.join(', ') : 'None'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPayingSub(sub)}
                      className="min-h-[38px] rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 text-xs font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      Mark Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSub(sub);
                        setFormOpen(true);
                      }}
                      className="min-h-[38px] rounded-xl glass-subtle px-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-emerald-500/40 cursor-pointer"
                    >
                      Configure
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <SubscriptionModal
        open={formOpen}
        editingSubscription={editingSub}
        onClose={() => {
          setFormOpen(false);
          setEditingSub(null);
        }}
      />

      <SubscriptionPaymentModal
        subscription={payingSub}
        onClose={() => setPayingSub(null)}
      />

      <SubscriptionCancelModal
        subscription={cancellingSub}
        onClose={() => setCancellingSub(null)}
      />

      <SubscriptionDetailModal
        subscription={detailSub}
        onClose={() => setDetailSub(null)}
        onEdit={(sub) => {
          setEditingSub(sub);
          setFormOpen(true);
        }}
        onMarkPaid={(sub) => setPayingSub(sub)}
        onTogglePause={handleTogglePause}
        onCancelSub={(sub) => setCancellingSub(sub)}
        onDeleteSub={(sub) => setDeletingSub(sub)}
        onEditTransaction={onEditTransaction}
      />

      <ConfirmModal
        open={Boolean(deletingSub)}
        title="Delete Subscription"
        message={`Delete "${deletingSub?.name || 'this subscription'}"? Your existing confirmed expense transactions will remain in the Transaction Ledger.`}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingSub(null)}
        loading={deleting}
      />
    </div>
  );
};
