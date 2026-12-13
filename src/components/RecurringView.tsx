import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle,
  Edit2,
  Loader2,
  Pause,
  Play,
  Plus,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  CurrencyCode,
  FIELD_LIMITS,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  RecurringFrequency,
  RecurringTransaction,
  SUPPORTED_CURRENCIES,
} from '../types/finance';
import { formatMoney } from '../lib/currency';
import { formatDateDisplay, toLocalDateInput } from '../lib/dateUtils';
import { ConfirmModal } from './BrandMark';
import { StaggerCard, StaggerContainer, triggerRipple } from './MotionPrimitives';

export const RecurringView: React.FC = () => {
  const {
    preferences,
    recurringTransactions,
    categories,
    wallets,
    saveRecurring,
    deleteRecurring,
    processRecurringNow,
  } = useFinance();

  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const dateFormat = preferences?.dateFormat ?? 'DD/MM/YYYY';
  const reduced = useReducedMotion();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransaction | null>(null);
  const [deleting, setDeleting] = useState<RecurringTransaction | null>(null);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(primaryCurrency);
  const [categoryId, setCategoryId] = useState('');
  const [walletId, setWalletId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [startDate, setStartDate] = useState(toLocalDateInput());
  const [merchant, setMerchant] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const filteredCats = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  const sortedRecurring = useMemo(
    () => [...recurringTransactions].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [recurringTransactions],
  );

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setType('expense');
    setAmount('');
    setCurrency(primaryCurrency);
    setCategoryId(categories.find((c) => c.type === 'expense')?.id || '');
    setWalletId(wallets[0]?.id || '');
    setPaymentMethod('bank_transfer');
    setFrequency('monthly');
    setStartDate(toLocalDateInput());
    setMerchant('');
    setNotes('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (r: RecurringTransaction) => {
    setEditing(r);
    setTitle(r.title);
    setType(r.type);
    setAmount(String(r.amount));
    setCurrency(r.currency);
    setCategoryId(r.categoryId);
    setWalletId(r.walletId);
    setPaymentMethod(r.paymentMethod);
    setFrequency(r.frequency);
    setStartDate(r.nextDueDate);
    setMerchant(r.merchant || '');
    setNotes(r.notes || '');
    setIsActive(r.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (saving || !title.trim() || !Number.isFinite(num) || num <= 0 || !walletId) return;
    setSaving(true);
    try {
      const cat = filteredCats.find((c) => c.id === categoryId) || filteredCats[0];
      await saveRecurring(
        {
          title: title.trim(),
          type,
          amount: num,
          currency,
          categoryId: cat?.id || 'cat_other_exp',
          categoryName: cat?.name || 'Other',
          walletId,
          paymentMethod,
          frequency,
          startDate,
          merchant: merchant.trim() || undefined,
          notes: notes.trim() || undefined,
          isActive,
        },
        editing?.id,
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (r: RecurringTransaction) => {
    await saveRecurring(
      {
        title: r.title,
        type: r.type,
        amount: r.amount,
        currency: r.currency,
        categoryId: r.categoryId,
        categoryName: r.categoryName,
        walletId: r.walletId,
        paymentMethod: r.paymentMethod,
        frequency: r.frequency,
        startDate: r.nextDueDate,
        merchant: r.merchant,
        notes: r.notes,
        isActive: !r.isActive,
      },
      r.id,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Recurring Schedules
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Automate rent, Etisalat/Du bills, subscriptions, and salary with duplicate protection
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            openCreate();
          }}
          className="ripple-surface btn-emerald-glow min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold text-slate-950 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Recurring Rule
        </button>
      </div>

      {sortedRecurring.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center space-y-3">
          <Repeat className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No recurring expenses or income rules yet. Add rent, phone bills, or monthly salary.
          </p>
          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              openCreate();
            }}
            className="ripple-surface btn-emerald-glow inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-950 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add First Schedule
          </button>
        </div>
      ) : (
        <StaggerContainer className="grid md:grid-cols-2 gap-4">
          {sortedRecurring.map((r) => (
            <StaggerCard
              key={r.id}
              className={`glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors hover:border-emerald-500/25 ${
                r.isActive ? '' : 'opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                      {r.title}
                    </h3>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                    {r.frequency} · {r.categoryName} · {walletMap.get(r.walletId)?.name || 'Wallet'}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`text-base font-mono font-bold tabular-nums ${
                      r.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {r.type === 'income' ? '+' : '-'}
                    {formatMoney(r.amount, r.currency)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {r.isActive ? 'Active' : 'Paused'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-200/60 dark:border-white/[0.06]">
                <div className="flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Next due: {formatDateDisplay(r.nextDueDate, dateFormat)}</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void processRecurringNow(r)}
                    title="Record occurrence now"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/12 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 font-medium transition-colors cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Record Now
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleActive(r)}
                    aria-label={r.isActive ? 'Pause schedule' : 'Resume schedule'}
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {r.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    aria-label={`Edit ${r.title}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-500 transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(r)}
                    aria-label={`Delete ${r.title}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </StaggerCard>
          ))}
        </StaggerContainer>
      )}

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl glass-panel p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {editing ? 'Edit Recurring Rule' : 'New Recurring Rule'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close recurring modal"
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl glass-subtle">
                  {(['expense', 'income'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setType(t);
                        const first = categories.find((c) => c.type === t);
                        if (first) setCategoryId(first.id);
                      }}
                      className={`min-h-[38px] rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        type === t
                          ? t === 'expense'
                            ? 'bg-rose-500 text-white shadow-sm'
                            : 'bg-emerald-500 text-slate-950 shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.REC_TITLE_MAX}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Apartment Rent, Du Fiber, Salary"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Amount</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Currency</label>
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
                    <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    >
                      {filteredCats.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Wallet</label>
                    <select
                      value={walletId}
                      onChange={(e) => setWalletId(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Frequency</label>
                    <select
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Next Due Date
                    </label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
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

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="min-h-[44px] rounded-xl glass-subtle px-4 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    onClick={(e) => triggerRipple(e)}
                    className="ripple-surface btn-emerald-glow flex-1 min-h-[44px] rounded-xl px-4 text-sm font-semibold text-slate-950 inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {saving ? 'Saving...' : 'Save Schedule'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Recurring Rule"
        message={`Delete "${deleting?.title}"? Previously recorded transactions will remain intact.`}
        onConfirm={async () => {
          if (deleting) {
            await deleteRecurring(deleting.id);
            setDeleting(null);
          }
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};
