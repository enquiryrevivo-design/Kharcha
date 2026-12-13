import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Loader2,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  BudgetScope,
  Category,
  CurrencyCode,
  FIELD_LIMITS,
  SUPPORTED_CURRENCIES,
} from '../types/finance';
import { CATEGORY_ICONS, COLOR_SWATCHES, ICON_CHOICES } from '../lib/defaults';
import { formatMoney } from '../lib/currency';
import { CategoryIcon, ConfirmModal } from './BrandMark';
import { StaggerCard, StaggerContainer, triggerRipple } from './MotionPrimitives';

export const BudgetsView: React.FC = () => {
  const {
    preferences,
    categories,
    budgetStatuses,
    saveBudget,
    deleteBudget,
    saveCategory,
    deleteCategory,
  } = useFinance();

  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<'budgets' | 'categories'>('budgets');

  // Budget Modal
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [scope, setScope] = useState<BudgetScope>('category');
  const [period, setPeriod] = useState<'monthly' | 'weekly'>('monthly');
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(primaryCurrency);
  const [savingBudget, setSavingBudget] = useState(false);
  const [deletingBudgetId, setDeletingBudgetId] = useState<string | null>(null);

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'expense' | 'income'>('expense');
  const [catIcon, setCatIcon] = useState('receipt');
  const [catColor, setCatColor] = useState(COLOR_SWATCHES[0]);
  const [savingCat, setSavingCat] = useState(false);
  const [deletingCat, setDeletingCat] = useState<Category | null>(null);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories],
  );

  const openNewBudget = () => {
    setEditingBudgetId(null);
    setScope('category');
    setPeriod('monthly');
    setCategoryId(expenseCategories[0]?.id || '');
    setAmount('');
    setCurrency(primaryCurrency);
    setBudgetModalOpen(true);
  };

  const openEditBudget = (id: string) => {
    const found = budgetStatuses.find((b) => b.budget.id === id)?.budget;
    if (!found) return;
    setEditingBudgetId(found.id);
    setScope(found.scope);
    setPeriod(found.period);
    setCategoryId(found.categoryId || expenseCategories[0]?.id || '');
    setAmount(String(found.amount));
    setCurrency(found.currency);
    setBudgetModalOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (savingBudget || !Number.isFinite(num) || num <= 0) return;
    setSavingBudget(true);
    try {
      const cat = expenseCategories.find((c) => c.id === categoryId);
      await saveBudget(
        {
          scope,
          period: scope === 'weekly_overall' ? 'weekly' : scope === 'monthly_overall' ? 'monthly' : period,
          categoryId: scope === 'category' ? cat?.id : undefined,
          categoryName: scope === 'category' ? cat?.name : undefined,
          amount: num,
          currency,
        },
        editingBudgetId ?? undefined,
      );
      setBudgetModalOpen(false);
    } finally {
      setSavingBudget(false);
    }
  };

  const openNewCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatType('expense');
    setCatIcon('receipt');
    setCatColor(COLOR_SWATCHES[0]);
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatType(cat.type);
    setCatIcon(cat.icon);
    setCatColor(cat.color);
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingCat || !catName.trim()) return;
    setSavingCat(true);
    try {
      await saveCategory(
        {
          name: catName.trim(),
          type: catType,
          icon: catIcon,
          color: catColor,
        },
        editingCat?.id,
      );
      setCatModalOpen(false);
    } finally {
      setSavingCat(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Budgets & Categories
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track spending caps with 80% warning & 100% exceedance alerts
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex p-1 rounded-xl glass-card">
            <button
              type="button"
              onClick={() => setTab('budgets')}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                tab === 'budgets'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Budgets ({budgetStatuses.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('categories')}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                tab === 'categories'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Categories ({categories.length})
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              if (tab === 'budgets') openNewBudget();
              else openNewCategory();
            }}
            className="ripple-surface btn-emerald-glow min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-slate-950 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {tab === 'budgets' ? 'New Budget' : 'New Category'}
          </button>
        </div>
      </div>

      {tab === 'budgets' ? (
        budgetStatuses.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No budgets set yet. Add a monthly overall, weekly, or category-specific limit.
            </p>
            <button
              type="button"
              onClick={(e) => {
                triggerRipple(e);
                openNewBudget();
              }}
              className="ripple-surface btn-emerald-glow inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-950 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create First Budget
            </button>
          </div>
        ) : (
          <StaggerContainer className="grid md:grid-cols-2 gap-4">
            {budgetStatuses.map((bs) => {
              const title =
                bs.budget.scope === 'category'
                  ? bs.budget.categoryName
                  : bs.budget.period === 'weekly'
                    ? 'Weekly Overall Budget'
                    : 'Monthly Overall Budget';

              const barColor =
                bs.status === 'exceeded'
                  ? 'bg-rose-500'
                  : bs.status === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';

              const pct = Math.min(100, bs.percentage);

              return (
                <StaggerCard
                  key={bs.budget.id}
                  className="glass-card rounded-2xl p-5 space-y-4 transition-colors hover:border-emerald-500/25"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
                      <div className="text-xs text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                        {bs.budget.period} limit · {bs.budget.scope.replace('_', ' ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditBudget(bs.budget.id)}
                        aria-label={`Edit ${title}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-slate-100/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingBudgetId(bs.budget.id)}
                        aria-label={`Delete ${title}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Status Banner with icon + text (never color-only!) */}
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        bs.status === 'exceeded'
                          ? 'text-rose-500'
                          : bs.status === 'warning'
                            ? 'text-amber-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {bs.status === 'ok' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      {bs.status === 'exceeded'
                        ? 'Budget exceeded (100%+)'
                        : bs.status === 'warning'
                          ? 'Nearing limit (80%+)'
                          : 'On track'}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {bs.percentage}%
                    </span>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-200/70 dark:bg-white/[0.06] overflow-hidden">
                    <motion.div
                      initial={reduced ? { width: `${pct}%` } : { width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full rounded-full ${barColor}`}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div>
                      <div className="text-slate-500">Allocated</div>
                      <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                        {formatMoney(bs.allocatedInPrimary, primaryCurrency)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Spent</div>
                      <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                        {formatMoney(bs.spentInPrimary, primaryCurrency)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-500">Remaining</div>
                      <div
                        className={`font-mono font-semibold mt-0.5 tabular-nums ${
                          bs.remainingInPrimary < 0
                            ? 'text-rose-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatMoney(bs.remainingInPrimary, primaryCurrency)}
                      </div>
                    </div>
                  </div>
                </StaggerCard>
              );
            })}
          </StaggerContainer>
        )
      ) : (
        <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat) => (
            <StaggerCard
              key={cat.id}
              className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors hover:border-emerald-500/25"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CategoryIcon iconName={cat.icon} color={cat.color} />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {cat.name}
                  </div>
                  <div className="text-xs text-slate-500 capitalize">
                    {cat.type} {cat.isDefault ? '· Default' : '· Custom'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditCategory(cat)}
                  aria-label={`Edit ${cat.name}`}
                  className="p-2 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-slate-100/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeletingCat(cat)}
                  aria-label={`Delete ${cat.name}`}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </StaggerCard>
          ))}
        </StaggerContainer>
      )}

      {/* Budget Modal */}
      <AnimatePresence>
        {budgetModalOpen && (
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
            onClick={() => setBudgetModalOpen(false)}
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
                  {editingBudgetId ? 'Edit Budget' : 'Create Budget'}
                </h3>
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(false)}
                  aria-label="Close budget modal"
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={(e) => void handleSaveBudget(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Scope</label>
                  <select
                    value={scope}
                    onChange={(e) => setScope(e.target.value as BudgetScope)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="category">Category-Specific Budget</option>
                    <option value="monthly_overall">Monthly Overall Budget</option>
                    <option value="weekly_overall">Weekly Overall Budget</option>
                  </select>
                </div>

                {scope === 'category' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                      >
                        {expenseCategories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Period</label>
                      <select
                        value={period}
                        onChange={(e) => setPeriod(e.target.value as 'monthly' | 'weekly')}
                        className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="monthly">Monthly</option>
                        <option value="weekly">Weekly</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Limit Amount
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="1500"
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

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setBudgetModalOpen(false)}
                    className="min-h-[44px] rounded-xl glass-subtle px-4 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingBudget}
                    onClick={(e) => triggerRipple(e)}
                    className="ripple-surface btn-emerald-glow flex-1 min-h-[44px] rounded-xl px-4 text-sm font-semibold text-slate-950 inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {savingBudget && <Loader2 className="w-4 h-4 animate-spin" />}
                    {savingBudget ? 'Saving...' : 'Save Budget'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Modal */}
      <AnimatePresence>
        {catModalOpen && (
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
            onClick={() => setCatModalOpen(false)}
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
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Tag className="w-4 h-4 text-emerald-500" />
                  {editingCat ? 'Edit Category' : 'New Category'}
                </h3>
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  aria-label="Close category modal"
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={(e) => void handleSaveCategory(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Name</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.CATEGORY_NAME_MAX}
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="e.g. DEWA Utility, Salik, India Family"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Type</label>
                  <select
                    value={catType}
                    onChange={(e) => setCatType(e.target.value as 'expense' | 'income')}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-2">Icon</label>
                  <div className="grid grid-cols-8 gap-2">
                    {ICON_CHOICES.map((ic) => {
                      const IconComp = CATEGORY_ICONS[ic];
                      const active = catIcon === ic;
                      return (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setCatIcon(ic)}
                          className={`h-9 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 scale-105'
                              : 'border-slate-200/80 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <IconComp className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-2">Color</label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        onClick={() => setCatColor(sw)}
                        className={`w-7 h-7 rounded-lg transition-transform cursor-pointer ${
                          catColor === sw ? 'ring-2 ring-emerald-400 dark:ring-white scale-110' : ''
                        }`}
                        style={{ backgroundColor: sw }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCatModalOpen(false)}
                    className="min-h-[44px] rounded-xl glass-subtle px-4 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingCat}
                    onClick={(e) => triggerRipple(e)}
                    className="ripple-surface btn-emerald-glow flex-1 min-h-[44px] rounded-xl px-4 text-sm font-semibold text-slate-950 inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {savingCat && <Loader2 className="w-4 h-4 animate-spin" />}
                    {savingCat ? 'Saving...' : 'Save Category'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deletingBudgetId)}
        title="Delete Budget"
        message="Remove this budget limit? Your historical transactions will not be affected."
        onConfirm={async () => {
          if (deletingBudgetId) {
            await deleteBudget(deletingBudgetId);
            setDeletingBudgetId(null);
          }
        }}
        onCancel={() => setDeletingBudgetId(null)}
      />

      <ConfirmModal
        open={Boolean(deletingCat)}
        title="Delete Category"
        message={`Remove "${deletingCat?.name}"? Existing transactions will retain their recorded category label.`}
        onConfirm={async () => {
          if (deletingCat) {
            await deleteCategory(deletingCat.id);
            setDeletingCat(null);
          }
        }}
        onCancel={() => setDeletingCat(null)}
      />
    </div>
  );
};
