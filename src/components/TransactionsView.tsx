import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types/finance';
import { computePeriodMetrics } from '../lib/accounting';
import { formatMoney, getTransactionPrimaryAmount } from '../lib/currency';
import { formatDateDisplay, formatTimeDisplay } from '../lib/dateUtils';
import {
  exportTransactionsToCSV,
  exportTransactionsToExcel,
  exportTransactionsToPDF,
} from '../lib/exports';
import { CategoryIcon, ConfirmModal } from './BrandMark';
import { TransactionsSkeleton } from './MotionPrimitives';

interface TransactionsViewProps {
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
}

const PAGE_SIZE = 20;

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  onAddTransaction,
  onEditTransaction,
}) => {
  const {
    dataLoading,
    preferences,
    transactions,
    categories,
    wallets,
    hasMoreTransactions,
    loadMoreTransactions,
    deleteTransaction,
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

  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>(
    'date_desc',
  );
  const [page, setPage] = useState(1);

  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );
  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const fromMs = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null;
    const toMs = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : null;

    const list = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (
        walletFilter !== 'all' &&
        tx.walletId !== walletFilter &&
        tx.toWalletId !== walletFilter
      ) {
        return false;
      }
      if (methodFilter !== 'all' && tx.paymentMethod !== methodFilter) return false;
      if (fromMs !== null && tx.timestampMs < fromMs) return false;
      if (toMs !== null && tx.timestampMs > toMs) return false;

      if (q) {
        const hay = `${tx.description} ${tx.merchant || ''} ${tx.categoryName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'date_asc') return a.timestampMs - b.timestampMs;
      if (sortBy === 'amount_desc') {
        return (
          getTransactionPrimaryAmount(b, primaryCurrency, rates) -
          getTransactionPrimaryAmount(a, primaryCurrency, rates)
        );
      }
      if (sortBy === 'amount_asc') {
        return (
          getTransactionPrimaryAmount(a, primaryCurrency, rates) -
          getTransactionPrimaryAmount(b, primaryCurrency, rates)
        );
      }
      return b.timestampMs - a.timestampMs;
    });

    return list;
  }, [
    transactions,
    searchText,
    typeFilter,
    categoryFilter,
    walletFilter,
    methodFilter,
    fromDate,
    toDate,
    sortBy,
    primaryCurrency,
    rates,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  );

  const filteredSummary = useMemo(
    () => computePeriodMetrics(filtered, primaryCurrency, rates),
    [filtered, primaryCurrency, rates],
  );

  const handleConfirmDelete = async () => {
    if (!deletingTx || deleting) return;
    setDeleting(true);
    try {
      await deleteTransaction(deletingTx.id);
      if (detailTx?.id === deletingTx.id) setDetailTx(null);
      setDeletingTx(null);
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearchText('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setWalletFilter('all');
    setMethodFilter('all');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Transaction Ledger
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {filtered.length} matching records · Net{' '}
            <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
              {formatMoney(filteredSummary.savings, primaryCurrency, { showSign: true })}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportTransactionsToCSV(filtered, wallets, primaryCurrency, rates)
            }
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl glass-card px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/30 active:scale-95 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportTransactionsToExcel(filtered, wallets, primaryCurrency, rates)
            }
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl glass-card px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/30 active:scale-95 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={() =>
              exportTransactionsToPDF(filtered, wallets, primaryCurrency, rates, {
                income: filteredSummary.income,
                expenses: filteredSummary.expenses,
                savings: filteredSummary.savings,
                periodLabel: fromDate || toDate ? `${fromDate || 'Start'} to ${toDate || 'Now'}` : 'Filtered Ledger',
              })
            }
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl glass-card px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/30 active:scale-95 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={onAddTransaction}
            className="btn-emerald-glow min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-slate-950 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Filters Glass Toolbar */}
      <div className="rounded-2xl glass-card p-4 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(1);
              }}
              placeholder="Search description, merchant, or category..."
              className="w-full min-h-[42px] rounded-xl glass-subtle pl-10 pr-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'all' | TransactionType);
              setPage(1);
            }}
            aria-label="Filter by type"
            className="min-h-[42px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
            <option value="transfer">Transfer</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="min-h-[42px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={walletFilter}
            onChange={(e) => {
              setWalletFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by wallet"
            className="min-h-[42px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Wallets</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value as 'all' | PaymentMethod);
              setPage(1);
            }}
            aria-label="Filter by payment method"
            className="min-h-[40px] rounded-xl glass-subtle px-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Payment Methods</option>
            {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="min-h-[40px] rounded-xl glass-subtle px-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="min-h-[40px] rounded-xl glass-subtle px-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          />

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort transactions"
              className="flex-1 min-h-[40px] rounded-xl glass-subtle px-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="min-h-[40px] rounded-xl glass-subtle px-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Transaction Rows or Skeleton */}
      {dataLoading ? (
        <TransactionsSkeleton />
      ) : (
        <div className="rounded-2xl glass-card overflow-hidden">
          {paginated.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No transactions match your current filters.
              </p>
              <button
                type="button"
                onClick={onAddTransaction}
                className="btn-emerald-glow inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Transaction
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
              {paginated.map((tx) => {
                const cat = categoryMap.get(tx.categoryId);
                const wallet = walletMap.get(tx.walletId);
                const toWallet = tx.toWalletId ? walletMap.get(tx.toWalletId) : undefined;
                const primaryVal = getTransactionPrimaryAmount(tx, primaryCurrency, rates);
                const isExpense = tx.type === 'expense';
                const isIncome = tx.type === 'income';

                return (
                  <div
                    key={tx.id}
                    className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-200/35 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setDetailTx(tx)}
                      className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <CategoryIcon
                        iconName={cat?.icon || (tx.type === 'transfer' ? 'repeat' : 'receipt')}
                        color={cat?.color || (tx.type === 'transfer' ? '#0EA5E9' : '#10B981')}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {tx.description}
                          {tx.merchant ? ` · ${tx.merchant}` : ''}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5">
                          <span>{tx.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {wallet?.name || 'Wallet'}
                            {toWallet ? ` → ${toWallet.name}` : ''}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{PAYMENT_METHOD_LABELS[tx.paymentMethod]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateDisplay(tx.date, dateFormat)}</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <div className="text-right">
                        <div
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            isIncome
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : isExpense
                                ? 'text-slate-900 dark:text-white'
                                : 'text-sky-600 dark:text-sky-400'
                          }`}
                        >
                          {isExpense ? '-' : isIncome ? '+' : ''}
                          {formatMoney(primaryVal, primaryCurrency)}
                        </div>
                        {tx.currency !== primaryCurrency && (
                          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                            {formatMoney(tx.amount, tx.currency)}
                          </div>
                        )}
                      </div>

                      <div className="hidden sm:flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailTx(tx)}
                          aria-label="View transaction details"
                          className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          aria-label="Edit transaction"
                          className="p-2 rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-slate-200/50 dark:hover:bg-white/5 cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTx(tx)}
                          aria-label="Delete transaction"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Footer */}
          <div className="px-5 py-3.5 border-t border-slate-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div>
              Page <strong className="text-slate-900 dark:text-white">{safePage}</strong> of{' '}
              <strong className="text-slate-900 dark:text-white">{totalPages}</strong>
            </div>
            <div className="flex items-center gap-2">
              {hasMoreTransactions && (
                <button
                  type="button"
                  onClick={loadMoreTransactions}
                  className="px-3 py-1.5 rounded-lg border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                >
                  Load Older Records
                </button>
              )}
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="p-2 rounded-lg glass-subtle disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="p-2 rounded-lg glass-subtle disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Details Glass Modal */}
      <AnimatePresence>
        {detailTx && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md rounded-3xl glass-panel p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Transaction Details
                </h3>
                <button
                  type="button"
                  onClick={() => setDetailTx(null)}
                  aria-label="Close details"
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/50 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="rounded-2xl glass-card-hero p-4 text-center">
                <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {detailTx.type}
                </div>
                <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {formatMoney(detailTx.amount, detailTx.currency)}
                </div>
                {detailTx.currency !== primaryCurrency && (
                  <div className="text-xs font-mono text-slate-500 mt-1">
                    ≈{' '}
                    {formatMoney(
                      getTransactionPrimaryAmount(detailTx, primaryCurrency, rates),
                      primaryCurrency,
                    )}{' '}
                    (Rate frozen: {detailTx.exchangeRateToPrimary})
                  </div>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                <div>
                  <dt className="text-slate-500">Description</dt>
                  <dd className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {detailTx.description}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Category</dt>
                  <dd className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {detailTx.categoryName}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Wallet</dt>
                  <dd className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {walletMap.get(detailTx.walletId)?.name || detailTx.walletId}
                    {detailTx.toWalletId
                      ? ` → ${walletMap.get(detailTx.toWalletId)?.name || detailTx.toWalletId}`
                      : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Payment Method</dt>
                  <dd className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {PAYMENT_METHOD_LABELS[detailTx.paymentMethod]}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Date</dt>
                  <dd className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {formatDateDisplay(detailTx.date, dateFormat)} ·{' '}
                    {formatTimeDisplay(detailTx.date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Merchant</dt>
                  <dd className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {detailTx.merchant || '—'}
                  </dd>
                </div>
                {detailTx.subscriptionBillingPeriod && (
                  <div className="col-span-2">
                    <dt className="text-slate-500">Subscription Billing Cycle</dt>
                    <dd className="font-mono font-medium text-emerald-500 mt-0.5 tabular-nums">
                      {formatDateDisplay(detailTx.subscriptionBillingPeriod, dateFormat)}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingTx(detailTx)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 px-4 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = detailTx;
                    setDetailTx(null);
                    onEditTransaction(target);
                  }}
                  className="btn-emerald-glow flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-slate-950 cursor-pointer"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit Transaction
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deletingTx)}
        title="Delete Transaction"
        message={`Delete "${deletingTx?.description || 'this transaction'}"? Your wallet balance will be reconciled immediately.`}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingTx(null)}
        loading={deleting}
      />
    </div>
  );
};
