import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Loader2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  CurrencyCode,
  FIELD_LIMITS,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  SUPPORTED_CURRENCIES,
  Subscription,
} from '../types/finance';
import { toLocalDateInput } from '../lib/dateUtils';
import {
  advanceSubscriptionDate,
  buildSubscriptionPaymentId,
} from '../lib/subscriptions';
import { triggerRipple } from './MotionPrimitives';

interface SubscriptionPaymentModalProps {
  subscription: Subscription | null;
  onClose: () => void;
}

export const SubscriptionPaymentModal: React.FC<SubscriptionPaymentModalProps> = ({
  subscription,
  onClose,
}) => {
  const { wallets, subscriptionPayments, transactions, markSubscriptionPaid } =
    useFinance();
  const reduced = useReducedMotion();

  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.isArchived),
    [wallets],
  );

  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('AED');
  const [paidDate, setPaidDate] = useState(toLocalDateInput());
  const [billingPeriod, setBillingPeriod] = useState('');
  const [walletId, setWalletId] = useState('');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('debit_card');
  const [paymentNickname, setPaymentNickname] = useState('');
  const [notes, setNotes] = useState('');
  const [advanceNextDate, setAdvanceNextDate] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!subscription) {
      setError('');
      setDone(false);
      return;
    }
    setError('');
    setDone(false);
    setAmount(String(subscription.amount));
    setCurrency(subscription.currency);
    setPaidDate(toLocalDateInput());
    setBillingPeriod(subscription.nextBillingDate);
    setWalletId(subscription.walletId || activeWallets[0]?.id || '');
    setPaymentMethod(subscription.paymentMethod);
    setPaymentNickname(subscription.paymentNickname || '');
    setNotes('');
    setAdvanceNextDate(true);
  }, [subscription, activeWallets]);

  const isDuplicatePeriod = useMemo(() => {
    if (!subscription || !billingPeriod) return false;
    const expectedId = buildSubscriptionPaymentId(subscription.id, billingPeriod);
    return (
      subscriptionPayments.some(
        (p) =>
          p.id === expectedId ||
          (p.subscriptionId === subscription.id &&
            p.billingPeriod === billingPeriod),
      ) ||
      transactions.some(
        (t) =>
          t.subscriptionId === subscription.id &&
          t.subscriptionBillingPeriod === billingPeriod,
      )
    );
  }, [subscription, billingPeriod, subscriptionPayments, transactions]);

  const nextPredictedDate = useMemo(() => {
    if (!subscription) return '';
    return advanceSubscriptionDate(
      subscription.nextBillingDate,
      subscription.billingFrequency,
      subscription.billingInterval,
    );
  }, [subscription]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscription || submitting || done) return;
    setError('');

    if (isDuplicatePeriod) {
      setError(
        'A payment is already recorded for this billing period. Update the billing period if recording another cycle.',
      );
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid payment amount greater than zero.');
      return;
    }
    if (!walletId) {
      setError('Please choose a wallet to deduct this expense from.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await markSubscriptionPaid({
        subscription,
        paidDate,
        amount: numericAmount,
        currency,
        walletId,
        paymentMethod,
        paymentNickname: paymentNickname.trim() || undefined,
        notes: notes.trim() || undefined,
        billingPeriod: billingPeriod || subscription.nextBillingDate,
        advanceNextBillingDate: advanceNextDate,
      });
      if (ok) {
        setDone(true);
        setTimeout(() => onClose(), 380);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to record subscription payment.',
      );
    } finally {
      setSubmitting(false);
    }
  };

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
            aria-labelledby="sub-pay-title"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto overscroll-contain pb-safe rounded-t-3xl sm:rounded-3xl glass-panel"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/70 dark:border-white/[0.08]">
              <h2
                id="sub-pay-title"
                className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2"
              >
                <CreditCard className="w-4 h-4 text-emerald-500" />
                Confirm Subscription Payment
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close payment modal"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleConfirm(e)} className="p-5 sm:p-6 space-y-4">
              <div className="rounded-2xl glass-subtle p-3.5">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {subscription.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {subscription.provider} · Creates one expense entry and logs payment history
                </div>
              </div>

              {isDuplicatePeriod && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-400">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    A payment is already recorded for billing cycle{' '}
                    <strong className="font-mono">{billingPeriod}</strong>.
                  </span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Amount Paid
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Paid Date
                  </label>
                  <input
                    type="date"
                    required
                    value={paidDate}
                    onChange={(e) => setPaidDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Billing Period
                  </label>
                  <input
                    type="date"
                    required
                    value={billingPeriod}
                    onChange={(e) => setBillingPeriod(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Wallet
                  </label>
                  <select
                    value={walletId}
                    onChange={(e) => setWalletId(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {activeWallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.currency})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Card / Payment Nickname (Optional)
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.SUB_PAYMENT_NICK_MAX}
                  value={paymentNickname}
                  onChange={(e) => setPaymentNickname(e.target.value)}
                  placeholder="Optional reference"
                  className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.TX_DESC_MAX}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Invoice # or payment memo"
                  className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-3 rounded-xl glass-subtle p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={advanceNextDate}
                  onChange={(e) => setAdvanceNextDate(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-500"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300">
                  Advance next billing date to{' '}
                  <strong className="font-mono text-slate-900 dark:text-white tabular-nums">
                    {nextPredictedDate}
                  </strong>
                </span>
              </label>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[46px] rounded-xl glass-subtle px-5 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || done || isDuplicatePeriod}
                  onClick={(e) => triggerRipple(e)}
                  className="ripple-surface btn-emerald-glow flex-1 min-h-[46px] rounded-xl px-5 text-sm font-semibold text-slate-950 inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {done ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Payment Recorded</span>
                    </>
                  ) : submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Recording...</span>
                    </>
                  ) : (
                    'Confirm & Record Expense'
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
