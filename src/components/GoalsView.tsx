import React, { useState } from 'react';
import { Calendar, Edit2, Loader2, PiggyBank, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  CurrencyCode,
  FIELD_LIMITS,
  SavingsGoal,
  SUPPORTED_CURRENCIES,
} from '../types/finance';
import { COLOR_SWATCHES } from '../lib/defaults';
import { convertCurrency, formatMoney } from '../lib/currency';
import { formatDateDisplay, toLocalDateInput } from '../lib/dateUtils';
import { ConfirmModal } from './BrandMark';
import { AnimatedMoney, StaggerCard, StaggerContainer, triggerRipple } from './MotionPrimitives';

export const GoalsView: React.FC = () => {
  const {
    preferences,
    savingsGoals,
    saveSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
  } = useFinance();

  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const rates = preferences?.exchangeRates ?? {
    AED: 1,
    INR: 0.04376,
    USD: 3.6725,
    EUR: 3.98,
    GBP: 4.66,
  };
  const dateFormat = preferences?.dateFormat ?? 'DD/MM/YYYY';
  const reduced = useReducedMotion();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [deleting, setDeleting] = useState<SavingsGoal | null>(null);
  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contributing, setContributing] = useState(false);

  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [currency, setCurrency] = useState<CurrencyCode>(primaryCurrency);
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return toLocalDateInput(d);
  });
  const [category, setCategory] = useState('Emergency Fund');
  const [color, setColor] = useState(COLOR_SWATCHES[0]);
  const [saving, setSaving] = useState(false);

  const totalSavedPrimary = savingsGoals.reduce(
    (sum, g) => sum + convertCurrency(g.currentAmount, g.currency, primaryCurrency, rates),
    0,
  );
  const totalTargetPrimary = savingsGoals.reduce(
    (sum, g) => sum + convertCurrency(g.targetAmount, g.currency, primaryCurrency, rates),
    0,
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setTargetAmount('');
    setCurrentAmount('0');
    setCurrency(primaryCurrency);
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    setTargetDate(toLocalDateInput(d));
    setCategory('Emergency Fund');
    setColor(COLOR_SWATCHES[0]);
    setModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditing(g);
    setName(g.name);
    setTargetAmount(String(g.targetAmount));
    setCurrentAmount(String(g.currentAmount));
    setCurrency(g.currency);
    setTargetDate(g.targetDate);
    setCategory(g.category);
    setColor(g.color);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetAmount);
    const current = Number(currentAmount) || 0;
    if (saving || !name.trim() || !Number.isFinite(target) || target <= 0) return;
    setSaving(true);
    try {
      await saveSavingsGoal(
        {
          name: name.trim(),
          targetAmount: target,
          currentAmount: Math.max(0, current),
          currency,
          targetDate,
          category: category.trim() || 'General',
          color,
        },
        editing?.id,
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    const added = Number(contribAmount);
    if (contributing || !contribGoal || !Number.isFinite(added) || added <= 0) return;
    setContributing(true);
    try {
      await contributeToGoal(contribGoal, added);
      setContribGoal(null);
      setContribAmount('');
    } finally {
      setContributing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Savings Goals
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Saved {formatMoney(totalSavedPrimary, primaryCurrency)} toward{' '}
            {formatMoney(totalTargetPrimary, primaryCurrency)} across {savingsGoals.length} goals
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
          New Savings Goal
        </button>
      </div>

      {savingsGoals.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center space-y-3">
          <PiggyBank className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create targets for an emergency fund, India savings, travel, or big purchases.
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
            Create First Goal
          </button>
        </div>
      ) : (
        <StaggerContainer className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {savingsGoals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
            return (
              <StaggerCard
                key={g.id}
                className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors hover:border-emerald-500/25"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-500">{g.category}</div>
                    <h3 className="font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                      {g.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(g)}
                      aria-label={`Edit ${g.name}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-emerald-500 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(g)}
                      aria-label={`Delete ${g.name}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      <AnimatedMoney value={g.currentAmount} currency={g.currency} />
                    </span>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      / {formatMoney(g.targetAmount, g.currency)}
                    </span>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-200/70 dark:bg-white/[0.06] overflow-hidden">
                    <motion.div
                      initial={reduced ? { width: `${pct}%` } : { width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: g.color }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {pct}% complete
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDateDisplay(g.targetDate, dateFormat)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    triggerRipple(e);
                    setContribGoal(g);
                    setContribAmount('');
                  }}
                  className="ripple-surface w-full min-h-[40px] rounded-xl border border-emerald-500/30 bg-emerald-500/12 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 active:scale-[0.98] transition-all cursor-pointer"
                >
                  + Add Contribution
                </button>
              </StaggerCard>
            );
          })}
        </StaggerContainer>
      )}

      {/* Goal Modal */}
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
              className="w-full max-w-md rounded-2xl glass-panel p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {editing ? 'Edit Savings Goal' : 'New Savings Goal'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close goal modal"
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Goal Name</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.GOAL_NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Emergency Fund, India Home, MacBook"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Category Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="Emergency, Travel..."
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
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
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Target Amount
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={targetAmount}
                      onChange={(e) => setTargetAmount(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Already Saved
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={currentAmount}
                      onChange={(e) => setCurrentAmount(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Target Date</label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-2">Color</label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        onClick={() => setColor(sw)}
                        className={`w-7 h-7 rounded-lg transition-transform cursor-pointer ${
                          color === sw ? 'ring-2 ring-emerald-400 dark:ring-white scale-110' : ''
                        }`}
                        style={{ backgroundColor: sw }}
                      />
                    ))}
                  </div>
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
                    {saving ? 'Saving...' : 'Save Goal'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contribution Modal */}
      <AnimatePresence>
        {contribGoal && (
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
            onClick={() => setContribGoal(null)}
          >
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl glass-panel p-6"
            >
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Add to {contribGoal.name}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Current: {formatMoney(contribGoal.currentAmount, contribGoal.currency)} /{' '}
                {formatMoney(contribGoal.targetAmount, contribGoal.currency)}
              </p>
              <form onSubmit={(e) => void handleContribute(e)} className="mt-4 space-y-4">
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  autoFocus
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  placeholder={`Amount in ${contribGoal.currency}`}
                  className="w-full min-h-[46px] rounded-xl glass-subtle px-4 text-base font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setContribGoal(null)}
                    className="min-h-[44px] rounded-xl glass-subtle px-4 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={contributing}
                    onClick={(e) => triggerRipple(e)}
                    className="ripple-surface btn-emerald-glow flex-1 min-h-[44px] rounded-xl px-4 text-sm font-semibold text-slate-950 inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {contributing && <Loader2 className="w-4 h-4 animate-spin" />}
                    {contributing ? 'Adding...' : 'Add Funds'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete Savings Goal"
        message={`Delete "${deleting?.name}"?`}
        onConfirm={async () => {
          if (deleting) {
            await deleteSavingsGoal(deleting.id);
            setDeleting(null);
          }
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};
