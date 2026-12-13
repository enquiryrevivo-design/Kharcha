import {
  AppNotification,
  Budget,
  ComputedWallet,
  CurrencyCode,
  RecurringTransaction,
  Subscription,
  Transaction,
  UserPreferences,
  Wallet,
} from '../types/finance';
import { convertCurrency, formatMoney, getTransactionPrimaryAmount } from './currency';
import { getFinancialMonthBounds, toLocalDateInput } from './dateUtils';
import { getDaysUntilDate } from './subscriptions';

/**
 * Computes accurate reconciled wallet balances from openingBalance + all transactions.
 * Accounting rules:
 * - Cash/Bank/Debit/Other:
 *   openingBalance + income(walletId) - expense(walletId) - transfer(from walletId) + transfer(to toWalletId)
 * - Credit Card:
 *   openingBalance (outstanding debt) + expense(walletId) - income/refund(walletId) - transfer(to toWalletId, i.e., bill payment)
 *   Note: Transfers between wallets do NOT count as expenses or income. Credit card bill payments reduce outstanding debt without counting as a second expense.
 */
export function computeWalletsWithBalances(
  wallets: Wallet[],
  transactions: Transaction[],
  prefs: UserPreferences,
): ComputedWallet[] {
  return wallets.map((w) => {
    let balance = w.openingBalance;
    let txCount = 0;

    for (const tx of transactions) {
      const involvesSource = tx.walletId === w.id;
      const involvesTarget = tx.type === 'transfer' && tx.toWalletId === w.id;

      if (!involvesSource && !involvesTarget) continue;
      txCount += 1;

      const amountInWalletCurrency =
        tx.currency === w.currency
          ? tx.amount
          : convertCurrency(tx.amount, tx.currency, w.currency, prefs.exchangeRates);

      if (w.type === 'credit') {
        if (involvesSource && tx.type === 'expense') {
          balance += amountInWalletCurrency;
        } else if (involvesSource && tx.type === 'income') {
          balance -= amountInWalletCurrency;
        } else if (involvesTarget && tx.type === 'transfer') {
          // Bill payment onto credit card reduces outstanding balance
          balance -= amountInWalletCurrency;
        } else if (involvesSource && tx.type === 'transfer') {
          // Cash advance / transfer out of credit card increases debt
          balance += amountInWalletCurrency;
        }
      } else {
        if (involvesSource && tx.type === 'income') {
          balance += amountInWalletCurrency;
        } else if (involvesSource && tx.type === 'expense') {
          balance -= amountInWalletCurrency;
        } else if (involvesSource && tx.type === 'transfer') {
          balance -= amountInWalletCurrency;
        } else if (involvesTarget && tx.type === 'transfer') {
          balance += amountInWalletCurrency;
        }
      }
    }

    const rounded = Number(balance.toFixed(2));
    const balanceInPrimary = convertCurrency(
      rounded,
      w.currency,
      prefs.primaryCurrency,
      prefs.exchangeRates,
    );

    return {
      ...w,
      currentBalance: rounded,
      balanceInPrimary,
      transactionCount: txCount,
    };
  });
}

export function computePeriodMetrics(
  transactions: Transaction[],
  primaryCurrency: CurrencyCode,
  ratesToAED: Record<CurrencyCode, number>,
) {
  let income = 0;
  let expenses = 0;
  let count = 0;

  for (const tx of transactions) {
    if (tx.type === 'transfer') continue;
    const val = getTransactionPrimaryAmount(tx, primaryCurrency, ratesToAED);
    if (tx.type === 'income') {
      income += val;
      count += 1;
    } else if (tx.type === 'expense') {
      expenses += val;
      count += 1;
    }
  }

  const savings = income - expenses;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;

  return {
    income: Number(income.toFixed(2)),
    expenses: Number(expenses.toFixed(2)),
    savings: Number(savings.toFixed(2)),
    savingsRate: Number(savingsRate.toFixed(1)),
    count,
  };
}

export interface BudgetStatus {
  budget: Budget;
  allocatedInPrimary: number;
  spentInPrimary: number;
  remainingInPrimary: number;
  percentage: number;
  status: 'ok' | 'warning' | 'exceeded';
}

export function computeBudgetStatuses(
  budgets: Budget[],
  allTransactions: Transaction[],
  prefs: UserPreferences,
): BudgetStatus[] {
  const now = new Date();
  const { start: monthStart, end: monthEnd } = getFinancialMonthBounds(
    now,
    prefs.financialMonthStartDay,
    0,
  );
  const dayOfWeek = now.getDay();
  const diffToMon = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMon, 0, 0, 0, 0);
  const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6, 23, 59, 59, 999);

  return budgets.map((b) => {
    const startMs = b.period === 'weekly' ? weekStart.getTime() : monthStart.getTime();
    const endMs = b.period === 'weekly' ? weekEnd.getTime() : monthEnd.getTime();

    const allocatedInPrimary = convertCurrency(
      b.amount,
      b.currency,
      prefs.primaryCurrency,
      prefs.exchangeRates,
    );

    let spentInPrimary = 0;
    for (const tx of allTransactions) {
      if (tx.type !== 'expense') continue;
      if (tx.timestampMs < startMs || tx.timestampMs > endMs) continue;
      if (b.scope === 'category' && tx.categoryId !== b.categoryId) continue;
      spentInPrimary += getTransactionPrimaryAmount(tx, prefs.primaryCurrency, prefs.exchangeRates);
    }

    spentInPrimary = Number(spentInPrimary.toFixed(2));
    const remainingInPrimary = Number((allocatedInPrimary - spentInPrimary).toFixed(2));
    const percentage =
      allocatedInPrimary > 0 ? Number(((spentInPrimary / allocatedInPrimary) * 100).toFixed(1)) : 0;

    const status: 'ok' | 'warning' | 'exceeded' =
      percentage >= 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'ok';

    return {
      budget: b,
      allocatedInPrimary,
      spentInPrimary,
      remainingInPrimary,
      percentage,
      status,
    };
  });
}

export function generateNotificationsAndInsights(
  transactions: Transaction[],
  budgetStatuses: BudgetStatus[],
  recurring: RecurringTransaction[],
  prefs: UserPreferences,
  subscriptions: Subscription[] = [],
): { notifications: AppNotification[]; insights: string[] } {
  const notifications: AppNotification[] = [];
  const insights: string[] = [];

  // 1. Budget notifications
  for (const bs of budgetStatuses) {
    const label =
      bs.budget.scope === 'category'
        ? bs.budget.categoryName || 'Category'
        : bs.budget.period === 'weekly'
          ? 'Weekly Overall'
          : 'Monthly Overall';

    if (bs.status === 'exceeded' && prefs.notifications.budgetExceeded100) {
      notifications.push({
        id: `budget-exceeded-${bs.budget.id}`,
        level: 'danger',
        title: `${label} budget exceeded`,
        message: `Spent ${formatMoney(bs.spentInPrimary, prefs.primaryCurrency)} of ${formatMoney(bs.allocatedInPrimary, prefs.primaryCurrency)} (${bs.percentage}%).`,
        actionView: 'budgets',
      });
    } else if (bs.status === 'warning' && prefs.notifications.budgetWarning80) {
      notifications.push({
        id: `budget-warn-${bs.budget.id}`,
        level: 'warning',
        title: `${label} budget nearing limit`,
        message: `${bs.percentage}% consumed — ${formatMoney(bs.remainingInPrimary, prefs.primaryCurrency)} remaining.`,
        actionView: 'budgets',
      });
    }
  }

  // 2. Upcoming recurring payments (within 5 days)
  if (prefs.notifications.recurringReminders) {
    const now = new Date();
    const todayStr = toLocalDateInput(now);
    const in5Days = toLocalDateInput(new Date(now.getTime() + 5 * 86400000));

    for (const rec of recurring) {
      if (!rec.isActive) continue;
      if (rec.nextDueDate >= todayStr && rec.nextDueDate <= in5Days) {
        notifications.push({
          id: `rec-due-${rec.id}`,
          level: 'info',
          title: `Upcoming: ${rec.title}`,
          message: `${formatMoney(rec.amount, rec.currency)} due on ${rec.nextDueDate}.`,
          actionView: 'recurring',
        });
      }
    }
  }

  // 2b. Subscription payment reminders & overdue alerts
  if (subscriptions.length > 0) {
    const todayStr = toLocalDateInput(new Date());
    for (const sub of subscriptions) {
      if (sub.status !== 'active') continue;
      const daysUntil = getDaysUntilDate(sub.nextBillingDate, todayStr);
      if (daysUntil < 0) {
        notifications.push({
          id: `sub-overdue-${sub.id}-${sub.nextBillingDate}`,
          level: 'danger',
          title: `Overdue subscription: ${sub.name}`,
          message: `${formatMoney(sub.amount, sub.currency)} was due on ${sub.nextBillingDate}. Confirm payment or update billing date.`,
          actionView: 'subscriptions',
        });
      } else if (daysUntil === 0 && sub.reminderSettings.onBillingDate) {
        notifications.push({
          id: `sub-due-today-${sub.id}-${sub.nextBillingDate}`,
          level: 'warning',
          title: `Due today: ${sub.name}`,
          message: `${formatMoney(sub.amount, sub.currency)} renewal due today (${sub.nextBillingDate}).`,
          actionView: 'subscriptions',
        });
      } else if (
        (daysUntil === 1 && sub.reminderSettings.oneDayBefore) ||
        (daysUntil <= 3 && daysUntil > 1 && sub.reminderSettings.threeDaysBefore) ||
        (daysUntil <= 7 && daysUntil > 3 && sub.reminderSettings.sevenDaysBefore)
      ) {
        notifications.push({
          id: `sub-upcoming-${sub.id}-${sub.nextBillingDate}`,
          level: 'info',
          title: `Subscription in ${daysUntil} day${daysUntil === 1 ? '' : 's'}: ${sub.name}`,
          message: `${formatMoney(sub.amount, sub.currency)} scheduled for ${sub.nextBillingDate}.`,
          actionView: 'subscriptions',
        });
      }
    }
  }

  // 3. Real data-driven insights (only when actual comparison data exists!)
  const now = new Date();
  const currentCycle = getFinancialMonthBounds(now, prefs.financialMonthStartDay, 0);
  const prevCycle = getFinancialMonthBounds(now, prefs.financialMonthStartDay, -1);

  const curExpenses = transactions.filter(
    (t) =>
      t.type === 'expense' &&
      t.timestampMs >= currentCycle.start.getTime() &&
      t.timestampMs <= currentCycle.end.getTime(),
  );
  const prevExpenses = transactions.filter(
    (t) =>
      t.type === 'expense' &&
      t.timestampMs >= prevCycle.start.getTime() &&
      t.timestampMs <= prevCycle.end.getTime(),
  );

  if (curExpenses.length > 0 && prevExpenses.length > 0) {
    const curByCat = new Map<string, { name: string; total: number }>();
    const prevByCat = new Map<string, { name: string; total: number }>();

    for (const t of curExpenses) {
      const val = getTransactionPrimaryAmount(t, prefs.primaryCurrency, prefs.exchangeRates);
      const entry = curByCat.get(t.categoryName) ?? { name: t.categoryName, total: 0 };
      entry.total += val;
      curByCat.set(t.categoryName, entry);
    }
    for (const t of prevExpenses) {
      const val = getTransactionPrimaryAmount(t, prefs.primaryCurrency, prefs.exchangeRates);
      const entry = prevByCat.get(t.categoryName) ?? { name: t.categoryName, total: 0 };
      entry.total += val;
      prevByCat.set(t.categoryName, entry);
    }

    for (const [catName, cur] of curByCat.entries()) {
      const prev = prevByCat.get(catName);
      if (prev && prev.total > 0) {
        const diffPct = Math.round(((cur.total - prev.total) / prev.total) * 100);
        if (diffPct >= 10) {
          insights.push(`You spent ${diffPct}% more on ${catName} this month compared with last month.`);
        } else if (diffPct <= -10) {
          insights.push(`Your ${catName} spending decreased by ${Math.abs(diffPct)}% compared with last month.`);
        }
      }
      if (insights.length >= 3) break;
    }
  } else if (curExpenses.length >= 3) {
    // Share top category insight from current month real data
    const totals = new Map<string, number>();
    let grand = 0;
    for (const t of curExpenses) {
      const val = getTransactionPrimaryAmount(t, prefs.primaryCurrency, prefs.exchangeRates);
      grand += val;
      totals.set(t.categoryName, (totals.get(t.categoryName) ?? 0) + val);
    }
    let topCat = '';
    let topVal = 0;
    for (const [k, v] of totals.entries()) {
      if (v > topVal) {
        topCat = k;
        topVal = v;
      }
    }
    if (topCat && grand > 0) {
      const share = Math.round((topVal / grand) * 100);
      insights.push(`${topCat} accounts for ${share}% of your spending this month (${formatMoney(topVal, prefs.primaryCurrency)}).`);
    }
  }

  return { notifications, insights };
}
