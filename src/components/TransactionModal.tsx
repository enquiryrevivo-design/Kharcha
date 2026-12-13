import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  CurrencyCode,
  FIELD_LIMITS,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  SUPPORTED_CURRENCIES,
  Transaction,
  TransactionType,
} from '../types/finance';
import { formatMoney, getRateBetween } from '../lib/currency';
import { toLocalDateTimeInput } from '../lib/dateUtils';
import { parseQuickEntry, type ParsedTransactionDraft } from '../lib/smartParser';
import { CategoryIcon, ConfirmModal } from './BrandMark';

interface TransactionModalProps {
  open: boolean;
  editingTx?: Transaction | null;
  defaultType?: TransactionType;
  onClose: () => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  editingTx,
  defaultType = 'expense',
  onClose,
}) => {
  const {
    preferences,
    wallets,
    categories,
    saveTransaction,
    deleteTransaction,
    saveCategory,
    showToast,
  } = useFinance();

  const primaryCurrency = preferences?.primaryCurrency ?? 'AED';
  const rates = preferences?.exchangeRates;

  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.isArchived),
    [wallets],
  );

  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(primaryCurrency);
  const [customRateToAED, setCustomRateToAED] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [date, setDate] = useState(toLocalDateTimeInput());
  const [description, setDescription] = useState('');
  const [merchant, setMerchant] = useState('');

  const [quickText, setQuickText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<ParsedTransactionDraft | null>(null);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const filteredCategories = useMemo(() => {
    const targetType = type === 'income' ? 'income' : 'expense';
    return categories.filter((c) => c.type === targetType);
  }, [categories, type]);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setQuickText('');
    setParsedPreview(null);
    setShowNewCat(false);
    setNewCatName('');
    setSavedSuccess(false);

    if (editingTx) {
      setType(editingTx.type);
      setAmount(String(editingTx.amount));
      setCurrency(editingTx.currency);
      setCustomRateToAED(
        editingTx.currency === 'AED' ? '' : String(editingTx.exchangeRateToAED),
      );
      setCategoryId(editingTx.categoryId);
      setWalletId(editingTx.walletId);
      setToWalletId(editingTx.toWalletId || '');
      setPaymentMethod(editingTx.paymentMethod);
      setDate(editingTx.date.slice(0, 16));
      setDescription(editingTx.description);
      setMerchant(editingTx.merchant || '');
    } else {
      setType(defaultType);
      setAmount('');
      setCurrency(primaryCurrency);
      setCustomRateToAED('');
      const initialCats = categories.filter(
        (c) => c.type === (defaultType === 'income' ? 'income' : 'expense'),
      );
      setCategoryId(initialCats[0]?.id || '');
      const firstWallet = activeWallets[0]?.id || '';
      const secondWallet = activeWallets[1]?.id || '';
      setWalletId(firstWallet);
      setToWalletId(secondWallet);
      setPaymentMethod(
        activeWallets[0]?.type === 'credit'
          ? 'credit_card'
          : activeWallets[0]?.type === 'bank'
            ? 'bank_transfer'
            : activeWallets[0]?.type === 'debit'
              ? 'debit_card'
              : 'cash',
      );
      setDate(toLocalDateTimeInput());
      setDescription('');
      setMerchant('');
    }
  }, [open, editingTx, defaultType, primaryCurrency, categories, activeWallets]);

  useEffect(() => {
    if (!open || type === 'transfer') return;
    if (!filteredCategories.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCategories[0]?.id || '');
    }
  }, [type, filteredCategories, categoryId, open]);

  const effectiveRates = rates ?? { AED: 1, INR: 0.04376, USD: 3.6725, EUR: 3.98, GBP: 4.66 };
  const parsedAmountNum = Number(amount);
  const effectiveRateToAED =
    currency === 'AED'
      ? 1
      : Number(customRateToAED) > 0
        ? Number(customRateToAED)
        : effectiveRates[currency];

  const previewConverted =
    parsedAmountNum > 0
      ? Number(
          (
            (parsedAmountNum * effectiveRateToAED) /
            (effectiveRates[primaryCurrency] || 1)
          ).toFixed(2),
        )
      : 0;

  const handleParseQuick = () => {
    if (!quickText.trim()) return;
    const draft = parseQuickEntry(quickText, categories, primaryCurrency);
    setParsedPreview(draft);
  };

  const applyParsedDraft = (draft: ParsedTransactionDraft) => {
    setType(draft.type);
    if (draft.amount) setAmount(String(draft.amount));
    setCurrency(draft.currency);
    setCustomRateToAED(
      draft.currency === 'AED' ? '' : String(effectiveRates[draft.currency]),
    );
    setCategoryId(draft.categoryId);
    setPaymentMethod(draft.paymentMethod);
    setDescription(draft.description);
    if (draft.merchant) setMerchant(draft.merchant);

    const matchingWallet = activeWallets.find((w) => {
      if (draft.paymentMethod === 'cash') return w.type === 'cash';
      if (draft.paymentMethod === 'credit_card') return w.type === 'credit';
      if (draft.paymentMethod === 'debit_card') return w.type === 'debit' || w.type === 'bank';
      if (draft.paymentMethod === 'bank_transfer') return w.type === 'bank';
      return false;
    });
    if (matchingWallet) setWalletId(matchingWallet.id);
    setParsedPreview(null);
    showToast('Parsed fields applied — review and tap Save.', 'info');
  };

  const handleWalletChange = (newWalletId: string) => {
    setWalletId(newWalletId);
    const w = activeWallets.find((item) => item.id === newWalletId);
    if (!w) return;
    if (w.type === 'credit') setPaymentMethod('credit_card');
    else if (w.type === 'cash') setPaymentMethod('cash');
    else if (w.type === 'debit') setPaymentMethod('debit_card');
    else if (w.type === 'bank') setPaymentMethod('bank_transfer');
  };

  const handleAddInlineCategory = async () => {
    const clean = newCatName.trim();
    if (!clean) return;
    await saveCategory({
      name: clean,
      type: type === 'income' ? 'income' : 'expense',
      icon: 'receipt',
      color: '#10B981',
    });
    setNewCatName('');
    setShowNewCat(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || savedSuccess) return;
    setErrorMsg('');

    const numAmt = Number(amount);
    if (!Number.isFinite(numAmt) || numAmt <= 0) {
      setErrorMsg('Please enter a valid positive amount.');
      return;
    }
    if (!walletId) {
      setErrorMsg('Please select a wallet.');
      return;
    }
    if (type === 'transfer') {
      if (!toWalletId || toWalletId === walletId) {
        setErrorMsg('Please select a different destination wallet for the transfer.');
        return;
      }
    }

    const selectedCat = categories.find((c) => c.id === categoryId);
    const categoryName =
      type === 'transfer'
        ? 'Wallet Transfer'
        : selectedCat?.name || 'Other';
    const resolvedCategoryId =
      type === 'transfer'
        ? 'cat_transfer'
        : selectedCat?.id || filteredCategories[0]?.id || 'cat_other_exp';

    setSubmitting(true);
    try {
      await saveTransaction(
        {
          type,
          amount: numAmt,
          currency,
          customRateToAED:
            currency !== 'AED' && Number(customRateToAED) > 0
              ? Number(customRateToAED)
              : undefined,
          categoryId: resolvedCategoryId,
          categoryName,
          walletId,
          toWalletId: type === 'transfer' ? toWalletId : undefined,
          paymentMethod,
          date,
          description:
            description.trim() ||
            (type === 'transfer' ? 'Transfer between wallets' : categoryName),
          merchant: merchant.trim() || undefined,
        },
        editingTx?.id,
      );
      setSavedSuccess(true);
      setTimeout(() => {
        onClose();
      }, 420);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingTx || submitting) return;
    setSubmitting(true);
    try {
      await deleteTransaction(editingTx.id);
      setConfirmDeleteOpen(false);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm sm:p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="tx-modal-title"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto overscroll-contain pb-safe rounded-t-3xl sm:rounded-3xl glass-panel"
            >
              {/* Mobile drag affordance */}
              <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-white/20 rounded-full mx-auto mt-3" />

              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/70 dark:border-white/[0.08]">
                <h2
                  id="tx-modal-title"
                  className="font-display text-lg font-semibold text-slate-900 dark:text-white"
                >
                  {editingTx ? 'Edit Transaction' : 'New Transaction'}
                </h2>
                <div className="flex items-center gap-2">
                  {editingTx && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(true)}
                      aria-label="Delete transaction"
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="p-2 rounded-xl text-slate-500 hover:bg-slate-200/50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-5">
                {savedSuccess ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="py-12 flex flex-col items-center justify-center gap-3 text-center"
                  >
                    <div className="w-14 h-14 rounded-2xl glass-card-hero flex items-center justify-center text-emerald-500">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <div className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {editingTx ? 'Changes Saved' : 'Transaction Recorded'}
                    </div>
                  </motion.div>
                ) : (
                  <>
                    {/* Smart Quick Entry */}
                    {!editingTx && (
                      <div className="rounded-2xl glass-subtle p-3.5 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Smart Quick Entry</span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={quickText}
                            onChange={(e) => setQuickText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleParseQuick();
                              }
                            }}
                            placeholder='Try: "Spent 25 AED on lunch using cash"'
                            className="flex-1 min-h-[40px] rounded-xl glass-card px-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleParseQuick}
                            className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/25 active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Parse
                          </button>
                        </div>

                        <AnimatePresence>
                          {parsedPreview && (
                            <motion.div
                              initial={{ opacity: 0, y: -6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2.5 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  Confirm Parsed Details
                                </span>
                                <span className="text-slate-500 dark:text-slate-400 capitalize">
                                  Confidence: {parsedPreview.confidence}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-700 dark:text-slate-300">
                                <div>
                                  Type: <strong className="capitalize">{parsedPreview.type}</strong>
                                </div>
                                <div>
                                  Amount:{' '}
                                  <strong className="font-mono">
                                    {parsedPreview.amount
                                      ? `${parsedPreview.currency} ${parsedPreview.amount}`
                                      : 'Not detected'}
                                  </strong>
                                </div>
                                <div>
                                  Category: <strong>{parsedPreview.categoryName}</strong>
                                </div>
                                <div>
                                  Method:{' '}
                                  <strong>{PAYMENT_METHOD_LABELS[parsedPreview.paymentMethod]}</strong>
                                </div>
                                <div className="col-span-2 truncate">
                                  Description: <strong>{parsedPreview.description}</strong>
                                </div>
                              </div>
                              <div className="flex justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setParsedPreview(null)}
                                  className="px-3 py-1.5 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-white/5 cursor-pointer"
                                >
                                  Discard
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyParsedDraft(parsedPreview)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Apply to Form
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}

                    {/* Main Form */}
                    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl glass-subtle">
                        {(['expense', 'income', 'transfer'] as TransactionType[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setType(t)}
                            className={`min-h-[40px] rounded-lg text-xs font-semibold capitalize transition-all active:scale-95 cursor-pointer ${
                              type === t
                                ? t === 'expense'
                                  ? 'bg-rose-500 text-white shadow-sm'
                                  : t === 'income'
                                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                                    : 'bg-sky-500 text-slate-950 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>

                      {errorMsg && (
                        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
                          {errorMsg}
                        </div>
                      )}

                      <div className="grid grid-cols-12 gap-3">
                        <div className="col-span-8">
                          <label
                            htmlFor="tx-amount"
                            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                          >
                            Amount
                          </label>
                          <input
                            id="tx-amount"
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0.00"
                            className="w-full min-h-[48px] rounded-xl glass-subtle px-4 text-xl font-mono font-semibold text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                        <div className="col-span-4">
                          <label
                            htmlFor="tx-currency"
                            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                          >
                            Currency
                          </label>
                          <select
                            id="tx-currency"
                            value={currency}
                            onChange={(e) => {
                              const next = e.target.value as CurrencyCode;
                              setCurrency(next);
                              setCustomRateToAED(
                                next === 'AED' ? '' : String(effectiveRates[next]),
                              );
                            }}
                            className="w-full min-h-[48px] rounded-xl glass-subtle px-3 text-sm font-mono font-semibold text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          >
                            {SUPPORTED_CURRENCIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {currency !== primaryCurrency && (
                        <div className="rounded-xl glass-subtle p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="text-slate-600 dark:text-slate-400">
                            Converted:{' '}
                            <strong className="font-mono text-slate-900 dark:text-white">
                              {formatMoney(previewConverted, primaryCurrency)}
                            </strong>{' '}
                            <span className="text-[11px]">
                              (1 {currency} ={' '}
                              {getRateBetween(currency, primaryCurrency, {
                                ...effectiveRates,
                                [currency]: effectiveRateToAED,
                              })}{' '}
                              {primaryCurrency})
                            </span>
                          </div>
                          {currency !== 'AED' && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-500">1 {currency} =</span>
                              <input
                                type="number"
                                step="0.00001"
                                min="0.00001"
                                value={customRateToAED}
                                onChange={(e) => setCustomRateToAED(e.target.value)}
                                aria-label="Custom exchange rate to AED"
                                className="w-24 rounded-lg glass-card px-2 py-1 font-mono text-xs text-slate-900 dark:text-white"
                              />
                              <span className="text-slate-500">AED</span>
                            </div>
                          )}
                        </div>
                      )}

                      <div className={`grid gap-3 ${type === 'transfer' ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                        <div>
                          <label
                            htmlFor="tx-wallet"
                            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                          >
                            {type === 'transfer' ? 'From Wallet' : 'Wallet'}
                          </label>
                          <select
                            id="tx-wallet"
                            value={walletId}
                            onChange={(e) => handleWalletChange(e.target.value)}
                            className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          >
                            {activeWallets.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.name} ({w.currency} {w.currentBalance.toFixed(0)})
                              </option>
                            ))}
                          </select>
                        </div>

                        {type === 'transfer' && (
                          <div>
                            <label
                              htmlFor="tx-towallet"
                              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                            >
                              To Wallet (or Credit Card Payoff)
                            </label>
                            <select
                              id="tx-towallet"
                              value={toWalletId}
                              onChange={(e) => setToWalletId(e.target.value)}
                              className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                            >
                              {activeWallets
                                .filter((w) => w.id !== walletId)
                                .map((w) => (
                                  <option key={w.id} value={w.id}>
                                    {w.name} ({w.type === 'credit' ? 'Credit Bill' : w.currency})
                                  </option>
                                ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {type === 'transfer' && (
                        <div className="flex items-center gap-2 text-xs text-sky-600 dark:text-sky-400">
                          <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Transfers update wallet balances (including credit card repayments) without
                            counting as expenses or income.
                          </span>
                        </div>
                      )}

                      {type !== 'transfer' && (
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label
                              htmlFor="tx-category"
                              className="text-xs font-medium text-slate-600 dark:text-slate-400"
                            >
                              Category
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowNewCat((prev) => !prev)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              Custom category
                            </button>
                          </div>

                          {showNewCat && (
                            <div className="flex gap-2 mb-2">
                              <input
                                type="text"
                                maxLength={FIELD_LIMITS.CATEGORY_NAME_MAX}
                                value={newCatName}
                                onChange={(e) => setNewCatName(e.target.value)}
                                placeholder="Category name (e.g. DEWA)"
                                className="flex-1 min-h-[40px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => void handleAddInlineCategory()}
                                className="px-3.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold cursor-pointer"
                              >
                                Add
                              </button>
                            </div>
                          )}

                          <div className="flex items-center gap-2.5">
                            {(() => {
                              const activeCat = filteredCategories.find((c) => c.id === categoryId);
                              return (
                                <CategoryIcon
                                  iconName={activeCat?.icon || 'receipt'}
                                  color={activeCat?.color || '#10B981'}
                                />
                              );
                            })()}
                            <select
                              id="tx-category"
                              value={categoryId}
                              onChange={(e) => setCategoryId(e.target.value)}
                              className="flex-1 min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                            >
                              {filteredCategories.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="tx-method"
                            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                          >
                            Payment Method
                          </label>
                          <select
                            id="tx-method"
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                            className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          >
                            {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="tx-date"
                            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                          >
                            Date & Time
                          </label>
                          <input
                            id="tx-date"
                            type="datetime-local"
                            required
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="tx-desc"
                            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                          >
                            Description / Notes
                          </label>
                          <input
                            id="tx-desc"
                            type="text"
                            maxLength={FIELD_LIMITS.TX_DESC_MAX}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="e.g. Lunch, RTA Nol topup, Rent"
                            className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="tx-merchant"
                            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                          >
                            Merchant (Optional)
                          </label>
                          <input
                            id="tx-merchant"
                            type="text"
                            maxLength={FIELD_LIMITS.TX_MERCHANT_MAX}
                            value={merchant}
                            onChange={(e) => setMerchant(e.target.value)}
                            placeholder="e.g. Carrefour, Careem, DEWA"
                            className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={onClose}
                          className="min-h-[48px] rounded-xl glass-subtle px-5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/10 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="btn-emerald-glow flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-slate-950 disabled:opacity-60 cursor-pointer"
                        >
                          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                          <span>
                            {submitting
                              ? 'Saving...'
                              : editingTx
                                ? 'Save Changes'
                                : 'Save Transaction'}
                          </span>
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete Transaction"
        message="This will permanently remove this transaction and automatically reconcile your wallet balance."
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDeleteOpen(false)}
        loading={submitting}
      />
    </>
  );
};
