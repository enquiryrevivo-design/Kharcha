import React, { useMemo } from 'react';
import {
  Ban,
  Calendar,
  CheckCircle2,
  Edit2,
  ExternalLink,
  Pause,
  Play,
  Receipt,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  PAYMENT_METHOD_LABELS,
  SUBSCRIPTION_CATEGORY_META,
  Subscription,
  Transaction,
} from '../types/finance';
import {
  convertCurrency,
  formatMoney,
  getTransactionPrimaryAmount,
} from '../lib/currency';
import { formatDateDisplay } from '../lib/dateUtils';
import {
  formatFrequencyLabel,
  getDaysUntilDate,
  getMonthlyEquivalent,
  getProviderInitials,
  getSubscriptionPaymentPrimaryAmount,
  getYearlyEquivalent,
} from '../lib/subscriptions';

interface SubscriptionDetailModalProps {
  subscription: Subscription | null;
  onClose: () => void;
  onEdit: (sub: Subscription) => void;
  onMarkPaid: (sub: Subscription) => void;
  onTogglePause: (sub: Subscription) => void;
  onCancelSub: (sub: Subscription) => void;
  onDeleteSub: (sub: Subscription) => void;
  onEditTransaction: (tx: Transaction) => void;
}

export const SubscriptionDetailModal: React.FC<SubscriptionDetailModalProps> = ({
  subscription,
  onClose,
  onEdit,
  onMarkPaid,
  onTogglePause,
  onCancelSub,
  onDeleteSub,
  onEditTransaction,
}) => {
  const {
    preferences,
    wallets,
    subscriptionPayments,
    transactions,
  } = useFinance();
  const reduced = useReducedMotion();

  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const dateFormat = preferences?.dateFormat ?? 'DD/MM/YYYY';
  const rates = preferences?.exchangeRates ?? {
    AED: 1,
    INR: 0.04376,
    USD: 3.6725,
    EUR: 3.98,
    GBP: 4.66,
  };

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );

  const payments = useMemo(() => {
    if (!subscription) return [];
    return subscriptionPayments
      .filter((p) => p.subscriptionId === subscription.id)
      .sort((a, b) => b.paidAtMs - a.paidAtMs);
  }, [subscription, subscriptionPayments]);

  const linkedTransactions = useMemo(() => {
    if (!subscription) return [];
    const paymentTxIds = new Set(payments.map((p) => p.transactionId));
    return transactions
      .filter(
        (t) =>
          t.subscriptionId === subscription.id || paymentTxIds.has(t.id),
      )
      .sort((a, b) => b.timestampMs - a.timestampMs);
  }, [subscription, payments, transactions]);

  const totalPaidPrimary = useMemo(
    () =>
      payments.reduce(
        (sum, p) =>
          sum + getSubscriptionPaymentPrimaryAmount(p, primaryCurrency, rates),
        0,
      ),
    [payments, primaryCurrency, rates],
  );

  if (!subscription) return null;

  const catMeta = SUBSCRIPTION_CATEGORY_META[subscription.category];
  const monthlyEqPrimary = convertCurrency(
    getMonthlyEquivalent(
      subscription.amount,
      subscription.billingFrequency,
      subscription.billingInterval,
    ),
    subscription.currency,
    primaryCurrency,
    rates,
  );
  const yearlyEqPrimary = convertCurrency(
    getYearlyEquivalent(
      subscription.amount,
      subscription.billingFrequency,
      subscription.billingInterval,
    ),
    subscription.currency,
    primaryCurrency,
    rates,
  );
  const daysUntil = getDaysUntilDate(subscription.nextBillingDate);
  const isOverdue = subscription.status === 'active' && daysUntil < 0;
  const walletName = walletMap.get(subscription.walletId)?.name || 'Wallet';

  return (
    <AnimatePresence>
      {subscription && (
        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md sm:p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sub-detail-title"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto overscroll-contain pb-safe rounded-t-3xl sm:rounded-3xl glass-panel"
          >
            {/* Header */}
            <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200/70 dark:border-white/[0.08] sticky top-0 z-10 glass-panel rounded-none">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center font-display font-bold text-sm text-white shrink-0 shadow-lg"
                  style={{
                    backgroundColor: `${catMeta.color}25`,
                    border: `1px solid ${catMeta.color}55`,
                    boxShadow: `0 0 22px -6px ${catMeta.color}88`,
                    color: catMeta.color,
                  }}
                >
                  {getProviderInitials(subscription.provider, subscription.name)}
                </div>
                <div className="min-w-0">
                  <h2
                    id="sub-detail-title"
                    className="font-display text-lg font-semibold text-slate-900 dark:text-white truncate"
                  >
                    {subscription.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {subscription.provider} · {catMeta.label} ·{' '}
                    <span
                      className={
                        subscription.status === 'active'
                          ? isOverdue
                            ? 'text-rose-400 font-semibold'
                            : 'text-emerald-400 font-semibold'
                          : subscription.status === 'paused'
                            ? 'text-amber-400 font-semibold'
                            : 'text-slate-400 font-semibold'
                      }
                    >
                      {isOverdue
                        ? 'Overdue'
                        : subscription.status.charAt(0).toUpperCase() +
                          subscription.status.slice(1)}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close subscription details"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Hero Summary Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl glass-card-hero p-3.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Billing Amount
                  </div>
                  <div className="text-base font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {formatMoney(subscription.amount, subscription.currency)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {formatFrequencyLabel(
                      subscription.billingFrequency,
                      subscription.billingInterval,
                    )}
                  </div>
                </div>

                <div className="rounded-2xl glass-subtle p-3.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Monthly Eq.
                  </div>
                  <div className="text-base font-mono font-semibold text-emerald-500 mt-1 tabular-nums">
                    {formatMoney(monthlyEqPrimary, primaryCurrency)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                    {formatMoney(yearlyEqPrimary, primaryCurrency)} / yr
                  </div>
                </div>

                <div className="rounded-2xl glass-subtle p-3.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Total Paid
                  </div>
                  <div className="text-base font-mono font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {formatMoney(totalPaidPrimary, primaryCurrency)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                    {payments.length} payment{payments.length === 1 ? '' : 's'}
                  </div>
                </div>

                <div className="rounded-2xl glass-subtle p-3.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {subscription.status === 'cancelled'
                      ? 'Cancelled On'
                      : 'Next Renewal'}
                  </div>
                  <div
                    className={`text-sm font-mono font-semibold mt-1 tabular-nums ${
                      isOverdue
                        ? 'text-rose-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {subscription.status === 'cancelled'
                      ? formatDateDisplay(
                          subscription.cancellationDate ||
                            subscription.nextBillingDate,
                          dateFormat,
                        )
                      : formatDateDisplay(
                          subscription.nextBillingDate,
                          dateFormat,
                        )}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {subscription.status === 'cancelled'
                      ? subscription.expiryDate
                        ? `Ends ${formatDateDisplay(subscription.expiryDate, dateFormat)}`
                        : 'Stopped tracking'
                      : isOverdue
                        ? `${Math.abs(daysUntil)}d overdue`
                        : daysUntil === 0
                          ? 'Due today'
                          : `In ${daysUntil} day${daysUntil === 1 ? '' : 's'}`}
                  </div>
                </div>
              </div>

              {/* Quick Actions Bar */}
              <div className="flex flex-wrap items-center gap-2">
                {subscription.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onMarkPaid(subscription);
                    }}
                    className="btn-emerald-glow min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-slate-950 whitespace-nowrap cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Mark as Paid
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(subscription);
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl glass-subtle px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 whitespace-nowrap cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit
                </button>

                {subscription.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => onTogglePause(subscription)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl glass-subtle px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-amber-500/40 whitespace-nowrap cursor-pointer"
                  >
                    {subscription.status === 'paused' ? (
                      <>
                        <Play className="w-3.5 h-3.5 text-emerald-500" />
                        Resume
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5 text-amber-500" />
                        Pause
                      </>
                    )}
                  </button>
                )}

                {subscription.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onCancelSub(subscription);
                    }}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3.5 text-xs font-medium text-rose-500 hover:bg-rose-500/10 whitespace-nowrap cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    Cancel Plan
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onDeleteSub(subscription);
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl glass-subtle px-3.5 text-xs font-medium text-slate-500 hover:text-rose-500 whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>

              {/* Metadata Grid */}
              <dl className="rounded-2xl glass-subtle p-4 grid sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-slate-500">Payment Method</dt>
                  <dd className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {PAYMENT_METHOD_LABELS[subscription.paymentMethod]}
                    {subscription.paymentNickname
                      ? ` · ${subscription.paymentNickname}`
                      : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Associated Wallet</dt>
                  <dd className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {walletName}
                  </dd>
                </div>
                {subscription.websiteUrl && (
                  <div>
                    <dt className="text-slate-500">Website</dt>
                    <dd className="mt-0.5">
                      <a
                        href={subscription.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-500 hover:underline font-medium break-all"
                      >
                        {subscription.websiteUrl}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </dd>
                  </div>
                )}
                {subscription.notes && (
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Notes</dt>
                    <dd className="text-slate-700 dark:text-slate-300 mt-0.5 whitespace-pre-wrap">
                      {subscription.notes}
                    </dd>
                  </div>
                )}
                {subscription.status === 'cancelled' && (
                  <div className="sm:col-span-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-3">
                    <div className="font-semibold text-rose-400">
                      Cancellation Details
                    </div>
                    <div className="text-slate-600 dark:text-slate-300 mt-1 space-y-0.5">
                      <div>
                        Cancelled on:{' '}
                        {formatDateDisplay(
                          subscription.cancellationDate || '',
                          dateFormat,
                        )}
                      </div>
                      {subscription.expiryDate && (
                        <div>
                          Final service expiry:{' '}
                          {formatDateDisplay(subscription.expiryDate, dateFormat)}
                        </div>
                      )}
                      {subscription.cancellationNotes && (
                        <div>Notes: {subscription.cancellationNotes}</div>
                      )}
                    </div>
                  </div>
                )}
              </dl>

              {/* Billing History */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                  Confirmed Payment History ({payments.length})
                </h3>
                {payments.length === 0 ? (
                  <p className="text-xs text-slate-500 rounded-2xl glass-subtle p-4 text-center">
                    No payments confirmed yet. Use "Mark as Paid" when you pay a billing cycle.
                  </p>
                ) : (
                  <div className="rounded-2xl glass-subtle divide-y divide-slate-200/60 dark:divide-white/[0.06] overflow-hidden">
                    {payments.map((p) => {
                      const valPrimary = getSubscriptionPaymentPrimaryAmount(
                        p,
                        primaryCurrency,
                        rates,
                      );
                      return (
                        <div
                          key={p.id}
                          className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-white">
                              Paid {formatDateDisplay(p.paidDate, dateFormat)}
                            </div>
                            <div className="text-slate-500 truncate mt-0.5">
                              Cycle {formatDateDisplay(p.billingPeriod, dateFormat)} ·{' '}
                              {walletMap.get(p.walletId)?.name || 'Wallet'} ·{' '}
                              {PAYMENT_METHOD_LABELS[p.paymentMethod]}
                            </div>
                          </div>
                          <div className="text-right shrink-0 font-mono tabular-nums">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {formatMoney(valPrimary, primaryCurrency)}
                            </div>
                            {p.currency !== primaryCurrency && (
                              <div className="text-[11px] text-slate-400">
                                {formatMoney(p.amount, p.currency)}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Linked Expense Transactions */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-emerald-500" />
                  Linked Expense Transactions ({linkedTransactions.length})
                </h3>
                {linkedTransactions.length === 0 ? (
                  <p className="text-xs text-slate-500 rounded-2xl glass-subtle p-4 text-center">
                    Confirmed payments automatically appear here as linked expense transactions.
                  </p>
                ) : (
                  <div className="rounded-2xl glass-subtle divide-y divide-slate-200/60 dark:divide-white/[0.06] overflow-hidden">
                    {linkedTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-white truncate">
                            {tx.description}
                          </div>
                          <div className="text-slate-500 mt-0.5">
                            {formatDateDisplay(tx.date, dateFormat)} · {tx.categoryName}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                            -
                            {formatMoney(
                              getTransactionPrimaryAmount(tx, primaryCurrency, rates),
                              primaryCurrency,
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onEditTransaction(tx);
                            }}
                            aria-label="Edit linked transaction"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-white/5 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
