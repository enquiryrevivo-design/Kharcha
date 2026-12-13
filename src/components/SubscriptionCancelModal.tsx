import React, { useEffect, useState } from 'react';
import { Ban, Loader2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import { FIELD_LIMITS, Subscription } from '../types/finance';
import { convertCurrency, formatMoney } from '../lib/currency';
import { toLocalDateInput } from '../lib/dateUtils';
import { getYearlyEquivalent } from '../lib/subscriptions';

interface SubscriptionCancelModalProps {
  subscription: Subscription | null;
  onClose: () => void;
}

export const SubscriptionCancelModal: React.FC<SubscriptionCancelModalProps> = ({
  subscription,
  onClose,
}) => {
  const { preferences, updateSubscriptionStatus } = useFinance();
  const reduced = useReducedMotion();

  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const rates = preferences?.exchangeRates ?? {
    AED: 1,
    INR: 0.04376,
    USD: 3.6725,
    EUR: 3.98,
    GBP: 4.66,
  };

  const [cancellationDate, setCancellationDate] = useState(toLocalDateInput());
  const [expiryDate, setExpiryDate] = useState('');
  const [cancellationNotes, setCancellationNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!subscription) return;
    setCancellationDate(toLocalDateInput());
    setExpiryDate(subscription.nextBillingDate || '');
    setCancellationNotes('');
  }, [subscription]);

  const annualSavings = subscription
    ? convertCurrency(
        getYearlyEquivalent(
          subscription.amount,
          subscription.billingFrequency,
          subscription.billingInterval,
        ),
        subscription.currency,
        primaryCurrency,
        rates,
      )
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscription || saving) return;
    setSaving(true);
    try {
      await updateSubscriptionStatus(subscription.id, 'cancelled', {
        cancellationDate,
        expiryDate: expiryDate || undefined,
        cancellationNotes: cancellationNotes.trim() || undefined,
      });
      onClose();
    } finally {
      setSaving(false);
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
            aria-labelledby="sub-cancel-title"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl glass-panel p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2
                id="sub-cancel-title"
                className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2"
              >
                <Ban className="w-4 h-4 text-rose-500" />
                Cancel Subscription
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cancel modal"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl glass-subtle p-3.5 space-y-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {subscription.name}
              </div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
                Estimated annual savings: {formatMoney(annualSavings, primaryCurrency)} / yr
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 leading-relaxed">
                This updates your KHARCHA tracking and stops future reminders. Remember to cancel directly with{' '}
                {subscription.provider} to stop external billing.
              </p>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Cancellation Date
                  </label>
                  <input
                    type="date"
                    required
                    value={cancellationDate}
                    onChange={(e) => setCancellationDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Service Expiry Date
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Cancellation Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.SUB_CANCEL_NOTES_MAX}
                  value={cancellationNotes}
                  onChange={(e) => setCancellationNotes(e.target.value)}
                  placeholder="Confirmation ID, reason for cancelling..."
                  className="w-full rounded-xl glass-subtle px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] rounded-xl glass-subtle px-4 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Keep Active
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-h-[44px] rounded-xl bg-rose-500/90 hover:bg-rose-500 px-4 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Mark as Cancelled
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
