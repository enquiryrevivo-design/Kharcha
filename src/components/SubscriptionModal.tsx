import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Info,
  Loader2,
  Repeat,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  CurrencyCode,
  FIELD_LIMITS,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  SUBSCRIPTION_CATEGORY_META,
  SUBSCRIPTION_FREQUENCY_LABELS,
  SUPPORTED_CURRENCIES,
  Subscription,
  SubscriptionBillingInterval,
  SubscriptionCategory,
  SubscriptionFrequency,
  SubscriptionIntervalUnit,
  SubscriptionReminderSettings,
  SubscriptionStatus,
} from '../types/finance';
import { convertCurrency, formatMoney } from '../lib/currency';
import { toLocalDateInput } from '../lib/dateUtils';
import {
  SUBSCRIPTION_QUICK_PRESETS,
  SubscriptionQuickPreset,
  getDefaultIntervalForFrequency,
  getMonthlyEquivalent,
  getYearlyEquivalent,
  normalizeOptionalHttpUrl,
} from '../lib/subscriptions';
import { triggerRipple } from './MotionPrimitives';

interface SubscriptionModalProps {
  open: boolean;
  editingSubscription: Subscription | null;
  onClose: () => void;
}

const DEFAULT_REMINDERS: SubscriptionReminderSettings = {
  sevenDaysBefore: false,
  threeDaysBefore: true,
  oneDayBefore: true,
  onBillingDate: true,
  browserNotifications: false,
};

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  open,
  editingSubscription,
  onClose,
}) => {
  const { preferences, wallets, cards, saveSubscription, showToast } = useFinance();
  const reduced = useReducedMotion();

  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.isArchived),
    [wallets],
  );
  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const rates = preferences?.exchangeRates ?? {
    AED: 1,
    INR: 0.04376,
    USD: 3.6725,
    EUR: 3.98,
    GBP: 4.66,
  };

  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [category, setCategory] = useState<SubscriptionCategory>('streaming');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('AED');
  const [billingFrequency, setBillingFrequency] =
    useState<SubscriptionFrequency>('monthly');
  const [intervalCount, setIntervalCount] = useState('1');
  const [intervalUnit, setIntervalUnit] =
    useState<SubscriptionIntervalUnit>('months');
  const [nextBillingDate, setNextBillingDate] = useState(toLocalDateInput());
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('debit_card');
  const [walletId, setWalletId] = useState('');
  const [cardId, setCardId] = useState('');
  const [paymentNickname, setPaymentNickname] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [reminders, setReminders] =
    useState<SubscriptionReminderSettings>(DEFAULT_REMINDERS);
  const [status, setStatus] = useState<SubscriptionStatus>('active');
  const [cancellationDate, setCancellationDate] = useState(toLocalDateInput());
  const [expiryDate, setExpiryDate] = useState('');
  const [cancellationNotes, setCancellationNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [savedDone, setSavedDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setError('');
      setSavedDone(false);
      return;
    }

    setError('');
    setSavedDone(false);

    if (editingSubscription) {
      setName(editingSubscription.name);
      setProvider(editingSubscription.provider);
      setCategory(editingSubscription.category);
      setAmount(String(editingSubscription.amount));
      setCurrency(editingSubscription.currency);
      setBillingFrequency(editingSubscription.billingFrequency);
      setIntervalCount(String(editingSubscription.billingInterval?.count || 1));
      setIntervalUnit(editingSubscription.billingInterval?.unit || 'months');
      setNextBillingDate(editingSubscription.nextBillingDate);
      setPaymentMethod(editingSubscription.paymentMethod);
      setWalletId(editingSubscription.walletId || activeWallets[0]?.id || '');
      setCardId(editingSubscription.cardId || '');
      setPaymentNickname(editingSubscription.paymentNickname || '');
      setWebsiteUrl(editingSubscription.websiteUrl || '');
      setNotes(editingSubscription.notes || '');
      setReminders(editingSubscription.reminderSettings || DEFAULT_REMINDERS);
      setStatus(editingSubscription.status);
      setCancellationDate(
        editingSubscription.cancellationDate || toLocalDateInput(),
      );
      setExpiryDate(editingSubscription.expiryDate || '');
      setCancellationNotes(editingSubscription.cancellationNotes || '');
    } else {
      const defaultCard = cards.find((c) => c.isDefault) || cards[0];
      setName('');
      setProvider('');
      setCategory('streaming');
      setAmount('');
      setCurrency('AED');
      setBillingFrequency('monthly');
      setIntervalCount('1');
      setIntervalUnit('months');
      setNextBillingDate(toLocalDateInput());
      setPaymentMethod(
        defaultCard?.cardType === 'credit' ? 'credit_card' : 'debit_card',
      );
      setWalletId(activeWallets[0]?.id || wallets[0]?.id || '');
      setCardId(defaultCard?.id || '');
      setPaymentNickname(
        defaultCard
          ? defaultCard.nickname || `•••• ${defaultCard.lastFourDigits}`
          : '',
      );
      setWebsiteUrl('');
      setNotes('');
      setReminders({ ...DEFAULT_REMINDERS });
      setStatus('active');
      setCancellationDate(toLocalDateInput());
      setExpiryDate('');
      setCancellationNotes('');
    }
  }, [open, editingSubscription, activeWallets, wallets, cards]);

  const applyPreset = (preset: SubscriptionQuickPreset) => {
    setName(preset.name);
    setProvider(preset.provider);
    setCategory(preset.category);
    setAmount(String(preset.suggestedAmount));
    setCurrency(preset.currency);
    setBillingFrequency(preset.billingFrequency);
    const defInterval = getDefaultIntervalForFrequency(preset.billingFrequency);
    setIntervalCount(String(defInterval.count));
    setIntervalUnit(defInterval.unit);
    setWebsiteUrl(preset.websiteUrl);
    setError('');
  };

  const handleCardSelect = (selectedId: string) => {
    setCardId(selectedId);
    const chosen = cards.find((c) => c.id === selectedId);
    if (chosen) {
      setPaymentNickname(chosen.nickname || `•••• ${chosen.lastFourDigits}`);
      if (chosen.cardType === 'credit') setPaymentMethod('credit_card');
      else if (chosen.cardType === 'debit') setPaymentMethod('debit_card');
    }
  };

  const handleFrequencyChange = (freq: SubscriptionFrequency) => {
    setBillingFrequency(freq);
    if (freq !== 'custom') {
      const def = getDefaultIntervalForFrequency(freq);
      setIntervalCount(String(def.count));
      setIntervalUnit(def.unit);
    }
  };

  const handleBrowserToggle = async (checked: boolean) => {
    if (!checked) {
      setReminders((prev) => ({ ...prev, browserNotifications: false }));
      return;
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Browser notifications are not supported in this browser.', 'info');
      setReminders((prev) => ({ ...prev, browserNotifications: false }));
      return;
    }
    if (Notification.permission === 'granted') {
      setReminders((prev) => ({ ...prev, browserNotifications: true }));
      return;
    }
    if (Notification.permission === 'denied') {
      showToast(
        'Browser notifications are blocked in site settings. In-app alerts remain active.',
        'info',
      );
      setReminders((prev) => ({ ...prev, browserNotifications: false }));
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        setReminders((prev) => ({ ...prev, browserNotifications: true }));
        showToast('Browser notifications enabled while KHARCHA is open.');
      } else {
        setReminders((prev) => ({ ...prev, browserNotifications: false }));
      }
    } catch {
      setReminders((prev) => ({ ...prev, browserNotifications: false }));
    }
  };

  const currentInterval: SubscriptionBillingInterval = useMemo(
    () =>
      billingFrequency === 'custom'
        ? {
            count: Math.max(1, Math.min(365, Math.trunc(Number(intervalCount) || 1))),
            unit: intervalUnit,
          }
        : getDefaultIntervalForFrequency(billingFrequency),
    [billingFrequency, intervalCount, intervalUnit],
  );

  const numericAmount = Number(amount) || 0;
  const monthlyPreview = getMonthlyEquivalent(
    numericAmount,
    billingFrequency,
    currentInterval,
  );
  const yearlyPreview = getYearlyEquivalent(
    numericAmount,
    billingFrequency,
    currentInterval,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || savedDone) return;
    setError('');

    const cleanName = name.trim();
    const cleanProvider = provider.trim() || cleanName;
    if (!cleanName) {
      setError('Please enter a subscription name.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter an amount greater than zero.');
      return;
    }
    if (!walletId) {
      setError('Please select an associated wallet.');
      return;
    }
    if (websiteUrl.trim() && !normalizeOptionalHttpUrl(websiteUrl)) {
      setError('Please enter a valid website URL (e.g. https://netflix.com).');
      return;
    }

    setSaving(true);
    try {
      await saveSubscription(
        {
          name: cleanName,
          provider: cleanProvider,
          category,
          amount: numericAmount,
          currency,
          billingFrequency,
          billingInterval: currentInterval,
          nextBillingDate,
          paymentMethod,
          walletId,
          cardId: cardId || undefined,
          paymentNickname: paymentNickname.trim() || undefined,
          websiteUrl: normalizeOptionalHttpUrl(websiteUrl),
          notes: notes.trim() || undefined,
          reminderSettings: reminders,
          status,
          cancellationDate: status === 'cancelled' ? cancellationDate : undefined,
          expiryDate: status === 'cancelled' ? expiryDate || undefined : undefined,
          cancellationNotes:
            status === 'cancelled' ? cancellationNotes.trim() || undefined : undefined,
        },
        editingSubscription?.id,
      );
      setSavedDone(true);
      setTimeout(() => onClose(), 380);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save subscription.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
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
            aria-labelledby="sub-modal-title"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto overscroll-contain pb-safe rounded-t-3xl sm:rounded-3xl glass-panel"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/70 dark:border-white/[0.08] sticky top-0 z-10 glass-panel rounded-none">
              <h2
                id="sub-modal-title"
                className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2"
              >
                <Repeat className="w-4 h-4 text-emerald-500" />
                {editingSubscription ? 'Edit Subscription' : 'Add Subscription'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close subscription modal"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="p-5 sm:p-6 space-y-5">
              {/* Optional Quick-Add Presets */}
              {!editingSubscription && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                      Quick Prefill (UAE & Popular)
                    </span>
                    <span className="text-[11px] text-slate-400">Tap to fill fields</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SUBSCRIPTION_QUICK_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className="min-h-[34px] rounded-xl glass-subtle px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-300 active:scale-95 transition-all cursor-pointer"
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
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

              {/* Name & Provider */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Subscription Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.SUB_NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Netflix 4K, Etisalat Elife"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Provider / Merchant
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.SUB_PROVIDER_MAX}
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    placeholder="e.g. Netflix, e&, Spotify"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Category, Amount, Currency */}
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SubscriptionCategory)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {Object.entries(SUBSCRIPTION_CATEGORY_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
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

              {/* Billing Frequency & Next Billing Date */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Billing Frequency
                  </label>
                  <select
                    value={billingFrequency}
                    onChange={(e) =>
                      handleFrequencyChange(e.target.value as SubscriptionFrequency)
                    }
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {Object.entries(SUBSCRIPTION_FREQUENCY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Next Billing Date
                  </label>
                  <input
                    type="date"
                    required
                    value={nextBillingDate}
                    onChange={(e) => setNextBillingDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Custom Recurring Interval */}
              {billingFrequency === 'custom' && (
                <div className="rounded-2xl glass-subtle p-3.5 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Repeat Every
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      required
                      value={intervalCount}
                      onChange={(e) => setIntervalCount(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Interval Unit
                    </label>
                    <select
                      value={intervalUnit}
                      onChange={(e) =>
                        setIntervalUnit(e.target.value as SubscriptionIntervalUnit)
                      }
                      className="w-full min-h-[42px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="days">Days</option>
                      <option value="weeks">Weeks</option>
                      <option value="months">Months</option>
                      <option value="years">Years</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Live Cost Equivalent Strip */}
              {numericAmount > 0 && (
                <div className="rounded-2xl glass-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Monthly equivalent:{' '}
                    <strong className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatMoney(
                        convertCurrency(monthlyPreview, currency, primaryCurrency, rates),
                        primaryCurrency,
                      )}
                    </strong>
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Annual projection:{' '}
                    <strong className="font-mono text-slate-900 dark:text-white tabular-nums">
                      {formatMoney(
                        convertCurrency(yearlyPreview, currency, primaryCurrency, rates),
                        primaryCurrency,
                      )}
                    </strong>
                  </span>
                </div>
              )}

              {/* Payment Method, Wallet, Optional Saved Card */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Associated Wallet
                  </label>
                  <select
                    value={walletId}
                    onChange={(e) => setWalletId(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {activeWallets.length === 0 ? (
                      <option value="">No wallets found</option>
                    ) : (
                      activeWallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.currency})
                        </option>
                      ))
                    )}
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

              <div className="grid sm:grid-cols-2 gap-3">
                {cards.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Saved Card (Optional)
                    </label>
                    <select
                      value={cardId}
                      onChange={(e) => handleCardSelect(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="">None selected</option>
                      {cards.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nickname ? `${c.nickname} ` : ''}•••• {c.lastFourDigits}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className={cards.length === 0 ? 'sm:col-span-2' : ''}>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Card / Payment Nickname (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.SUB_PAYMENT_NICK_MAX}
                    value={paymentNickname}
                    onChange={(e) => setPaymentNickname(e.target.value)}
                    placeholder="e.g. ENBD Visa •••• 4821"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Website & Status */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Website URL (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.SUB_URL_MAX}
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* Cancellation details if status === cancelled */}
              {status === 'cancelled' && (
                <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-4 space-y-3">
                  <div className="text-xs font-semibold text-rose-400">
                    Cancellation Tracking
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Cancellation Date
                      </label>
                      <input
                        type="date"
                        value={cancellationDate}
                        onChange={(e) => setCancellationDate(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Final Service Expiry Date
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
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Cancellation Notes (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.SUB_CANCEL_NOTES_MAX}
                      value={cancellationNotes}
                      onChange={(e) => setCancellationNotes(e.target.value)}
                      placeholder="Reason or confirmation reference..."
                      className="w-full min-h-[42px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    KHARCHA tracks your cancellation status for budgeting only and does not cancel external merchant accounts.
                  </p>
                </div>
              )}

              {/* Reminder Preferences */}
              <div className="rounded-2xl glass-subtle p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-emerald-500" />
                    Reminder Preferences
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      ['sevenDaysBefore', '7 days before'],
                      ['threeDaysBefore', '3 days before'],
                      ['oneDayBefore', '1 day before'],
                      ['onBillingDate', 'On billing date'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 rounded-xl glass-subtle px-2.5 py-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={reminders[key]}
                        onChange={(e) =>
                          setReminders((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="w-3.5 h-3.5 rounded accent-emerald-500"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reminders.browserNotifications}
                    onChange={(e) => void handleBrowserToggle(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded accent-emerald-500"
                  />
                  <div className="text-xs">
                    <div className="font-medium text-slate-800 dark:text-slate-200">
                      Request browser notifications when KHARCHA is open
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1 mt-0.5">
                      <Info className="w-3 h-3 shrink-0 mt-0.5 text-slate-400" />
                      <span>
                        In-app alerts always appear inside KHARCHA. Background notifications when the app is closed depend on browser and OS support.
                      </span>
                    </div>
                  </div>
                </label>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.SUB_NOTES_MAX}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Plan tier, shared members, contract renewal notes..."
                  className="w-full rounded-xl glass-subtle px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none resize-none"
                />
              </div>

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
                  disabled={saving || savedDone}
                  onClick={(e) => triggerRipple(e)}
                  className="ripple-surface btn-emerald-glow flex-1 min-h-[46px] rounded-xl px-5 text-sm font-semibold text-slate-950 inline-flex items-center justify-center gap-2 disabled:opacity-75 cursor-pointer"
                >
                  {savedDone ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Saved</span>
                    </>
                  ) : saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : editingSubscription ? (
                    'Save Changes'
                  ) : (
                    'Add Subscription'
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
