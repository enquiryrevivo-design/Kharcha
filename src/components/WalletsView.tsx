import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Building2,
  CreditCard,
  Edit2,
  Landmark,
  Loader2,
  Plus,
  Trash2,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  ComputedWallet,
  CurrencyCode,
  FIELD_LIMITS,
  SUPPORTED_CURRENCIES,
  WALLET_TYPE_LABELS,
  WalletType,
} from '../types/finance';
import { COLOR_SWATCHES } from '../lib/defaults';
import { formatMoney } from '../lib/currency';
import { formatDateDisplay } from '../lib/dateUtils';
import { ConfirmModal } from './BrandMark';
import { AnimatedMoney, StaggerCard, StaggerContainer, triggerRipple } from './MotionPrimitives';

interface WalletsViewProps {
  onOpenTransfer: () => void;
}

export const WalletsView: React.FC<WalletsViewProps> = ({ onOpenTransfer }) => {
  const { preferences, wallets, transactions, saveWallet, deleteWallet } = useFinance();
  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const dateFormat = preferences?.dateFormat ?? 'DD/MM/YYYY';
  const reduced = useReducedMotion();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<ComputedWallet | null>(null);
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [deletingWallet, setDeletingWallet] = useState<ComputedWallet | null>(null);

  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('bank');
  const [currency, setCurrency] = useState<CurrencyCode>(primaryCurrency);
  const [openingBalance, setOpeningBalance] = useState('0');
  const [creditLimit, setCreditLimit] = useState('15000');
  const [color, setColor] = useState(COLOR_SWATCHES[0]);
  const [saving, setSaving] = useState(false);

  const { totalLiquid, totalCreditDebt } = useMemo(() => {
    let liquid = 0;
    let debt = 0;
    for (const w of wallets) {
      if (w.isArchived) continue;
      if (w.type === 'credit') debt += Math.max(0, w.balanceInPrimary);
      else liquid += w.balanceInPrimary;
    }
    return { totalLiquid: liquid, totalCreditDebt: debt };
  }, [wallets]);

  const openCreate = () => {
    setEditingWallet(null);
    setName('');
    setType('bank');
    setCurrency(primaryCurrency);
    setOpeningBalance('0');
    setCreditLimit('15000');
    setColor(COLOR_SWATCHES[0]);
    setModalOpen(true);
  };

  const openEdit = (w: ComputedWallet) => {
    setEditingWallet(w);
    setName(w.name);
    setType(w.type);
    setCurrency(w.currency);
    setOpeningBalance(String(w.openingBalance));
    setCreditLimit(String(w.creditLimit ?? 15000));
    setColor(w.color);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !name.trim()) return;
    setSaving(true);
    try {
      await saveWallet(
        {
          name: name.trim(),
          type,
          currency,
          openingBalance: Number(openingBalance) || 0,
          creditLimit: type === 'credit' ? Math.max(0, Number(creditLimit) || 0) : undefined,
          color,
        },
        editingWallet?.id,
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const selectedWallet = useMemo(
    () => wallets.find((w) => w.id === selectedWalletId) || null,
    [wallets, selectedWalletId],
  );

  const selectedWalletTx = useMemo(() => {
    if (!selectedWalletId) return [];
    return transactions
      .filter((t) => t.walletId === selectedWalletId || t.toWalletId === selectedWalletId)
      .slice(0, 25);
  }, [transactions, selectedWalletId]);

  const WalletTypeIcon = (wt: WalletType) => {
    if (wt === 'credit') return CreditCard;
    if (wt === 'bank') return Landmark;
    if (wt === 'debit') return Building2;
    return WalletIcon;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Wallets & Cards
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Reconciled balances across cash, bank accounts, and credit cards
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              onOpenTransfer();
            }}
            className="ripple-surface min-h-[42px] inline-flex items-center gap-2 rounded-xl glass-card px-4 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-sky-500/35 active:scale-[0.98] transition-all cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4 text-sky-500" />
            Transfer / Pay Card
          </button>
          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              openCreate();
            }}
            className="ripple-surface btn-emerald-glow min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold text-slate-950 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Wallet
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <StaggerContainer className="grid sm:grid-cols-3 gap-4">
        <StaggerCard className="glass-card-hero rounded-2xl p-5">
          <div className="text-xs text-slate-600 dark:text-emerald-200/80">Liquid Available Balance</div>
          <div className="text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            <AnimatedMoney value={totalLiquid} currency={primaryCurrency} />
          </div>
        </StaggerCard>
        <StaggerCard className="glass-card rounded-2xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Credit Card Outstanding</div>
          <div className="text-2xl font-mono font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            <AnimatedMoney value={totalCreditDebt} currency={primaryCurrency} />
          </div>
        </StaggerCard>
        <StaggerCard className="glass-card rounded-2xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Net Position</div>
          <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            <AnimatedMoney value={totalLiquid - totalCreditDebt} currency={primaryCurrency} />
          </div>
        </StaggerCard>
      </StaggerContainer>

      {/* Wallets Grid */}
      <StaggerContainer className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {wallets.map((w) => {
          const Icon = WalletTypeIcon(w.type);
          const isCredit = w.type === 'credit';
          const utilization =
            isCredit && w.creditLimit && w.creditLimit > 0
              ? Math.min(100, Math.round((Math.max(0, w.currentBalance) / w.creditLimit) * 100))
              : null;

          return (
            <StaggerCard
              key={w.id}
              className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors hover:border-emerald-500/25"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${w.color}22`, color: w.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                      {w.name}
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {WALLET_TYPE_LABELS[w.type]} · {w.currency}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(w)}
                    aria-label={`Edit ${w.name}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-slate-100/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingWallet(w)}
                    aria-label={`Delete ${w.name}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isCredit ? 'Outstanding Due' : 'Current Balance'}
                </div>
                <div
                  className={`text-2xl font-mono font-bold mt-0.5 tabular-nums ${
                    isCredit && w.currentBalance > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  <AnimatedMoney value={w.currentBalance} currency={w.currency} />
                </div>
                {w.currency !== primaryCurrency && (
                  <div className="text-xs font-mono text-slate-400 mt-0.5 tabular-nums">
                    ≈ {formatMoney(w.balanceInPrimary, primaryCurrency)}
                  </div>
                )}

                {utilization !== null && (
                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                      <span>Utilization {utilization}%</span>
                      <span>Limit {formatMoney(w.creditLimit || 0, w.currency)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200/70 dark:bg-white/[0.06] overflow-hidden">
                      <motion.div
                        initial={reduced ? { width: `${utilization}%` } : { width: 0 }}
                        animate={{ width: `${utilization}%` }}
                        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                        className={`h-full rounded-full ${
                          utilization >= 80 ? 'bg-rose-500' : 'bg-amber-500'
                        }`}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200/60 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Opening: <span className="font-mono">{formatMoney(w.openingBalance, w.currency)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedWalletId(w.id)}
                  className="font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {w.transactionCount} txns · View
                </button>
              </div>
            </StaggerCard>
          );
        })}
      </StaggerContainer>

      {/* Wallet Ledger Drawer Modal */}
      <AnimatePresence>
        {selectedWallet && (
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
            onClick={() => setSelectedWalletId(null)}
          >
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[85vh] overflow-y-auto overscroll-contain rounded-2xl glass-panel p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {selectedWallet.name} Activity
                  </h3>
                  <p className="text-xs text-slate-500">
                    Current: {formatMoney(selectedWallet.currentBalance, selectedWallet.currency)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWalletId(null)}
                  aria-label="Close activity"
                  className="p-2 rounded-lg text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {selectedWalletTx.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No transactions on this wallet yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
                  {selectedWalletTx.map((tx) => (
                    <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-white truncate">
                          {tx.description}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {tx.categoryName} · {formatDateDisplay(tx.date, dateFormat)}
                        </div>
                      </div>
                      <div className="font-mono font-semibold text-slate-900 dark:text-white shrink-0 tabular-nums">
                        {tx.type === 'expense' ? '-' : tx.type === 'income' ? '+' : ''}
                        {formatMoney(tx.amount, tx.currency)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create / Edit Wallet Modal */}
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
                  {editingWallet ? 'Edit Wallet' : 'Add New Wallet'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close wallet modal"
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Wallet Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.WALLET_NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. ENBD Salary, Nol Card, HDFC NRE"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Type
                    </label>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value as WalletType)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    >
                      {Object.entries(WALLET_TYPE_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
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
                      {type === 'credit' ? 'Opening Outstanding Due' : 'Opening Balance'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={openingBalance}
                      onChange={(e) => setOpeningBalance(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  {type === 'credit' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Credit Limit
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={creditLimit}
                        onChange={(e) => setCreditLimit(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                    Accent Color
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        onClick={() => setColor(sw)}
                        aria-label={`Select color ${sw}`}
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
                    className="min-h-[44px] rounded-xl glass-subtle px-4 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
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
                    {saving ? 'Saving...' : editingWallet ? 'Save Changes' : 'Create Wallet'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deletingWallet)}
        title="Delete Wallet"
        message={`Remove "${deletingWallet?.name}"? Existing transactions referencing this wallet will keep their records.`}
        onConfirm={async () => {
          if (deletingWallet) {
            await deleteWallet(deletingWallet.id);
            setDeletingWallet(null);
          }
        }}
        onCancel={() => setDeletingWallet(null)}
      />
    </div>
  );
};
