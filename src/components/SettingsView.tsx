import React, { useEffect, useState } from 'react';
import {
  Bell,
  Download,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Save,
  Sun,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  CurrencyCode,
  DateFormatOption,
  SUPPORTED_CURRENCIES,
} from '../types/finance';
import { CURRENCY_META } from '../lib/currency';
import {
  exportTransactionsToCSV,
  exportTransactionsToExcel,
  exportTransactionsToPDF,
} from '../lib/exports';
import { computePeriodMetrics } from '../lib/accounting';
import { PWAInstallButton } from './PWAInstallButton';
import { ScrollReveal, triggerRipple } from './MotionPrimitives';

export const SettingsView: React.FC = () => {
  const {
    user,
    preferences,
    transactions,
    wallets,
    updatePreferences,
    refreshLiveExchangeRates,
    logout,
  } = useFinance();

  const [primaryCurrency, setPrimaryCurrency] = useState<CurrencyCode>(
    preferences?.primaryCurrency ?? 'AED',
  );
  const [monthlyBudget, setMonthlyBudget] = useState(
    String(preferences?.monthlyBudget ?? 8000),
  );
  const [monthStartDay, setMonthStartDay] = useState(
    String(preferences?.financialMonthStartDay ?? 1),
  );
  const [dateFormat, setDateFormat] = useState<DateFormatOption>(
    preferences?.dateFormat ?? 'DD/MM/YYYY',
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(preferences?.theme ?? 'dark');
  const [rates, setRates] = useState<Record<CurrencyCode, string>>({
    AED: '1',
    INR: String(preferences?.exchangeRates?.INR ?? 0.04376),
    USD: String(preferences?.exchangeRates?.USD ?? 3.6725),
    EUR: String(preferences?.exchangeRates?.EUR ?? 3.98),
    GBP: String(preferences?.exchangeRates?.GBP ?? 4.66),
  });
  const [notifications, setNotifications] = useState(
    preferences?.notifications ?? {
      budgetWarning80: true,
      budgetExceeded100: true,
      recurringReminders: true,
      monthlySummary: true,
    },
  );
  const [saving, setSaving] = useState(false);
  const [fetchingRates, setFetchingRates] = useState(false);

  useEffect(() => {
    if (!preferences) return;
    setPrimaryCurrency(preferences.primaryCurrency);
    setMonthlyBudget(String(preferences.monthlyBudget));
    setMonthStartDay(String(preferences.financialMonthStartDay));
    setDateFormat(preferences.dateFormat);
    setTheme(preferences.theme);
    setRates({
      AED: '1',
      INR: String(preferences.exchangeRates.INR),
      USD: String(preferences.exchangeRates.USD),
      EUR: String(preferences.exchangeRates.EUR),
      GBP: String(preferences.exchangeRates.GBP),
    });
    setNotifications(preferences.notifications);
  }, [preferences]);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await updatePreferences({
        primaryCurrency,
        monthlyBudget: Math.max(0, Number(monthlyBudget) || 0),
        financialMonthStartDay: Math.max(1, Math.min(28, Number(monthStartDay) || 1)),
        dateFormat,
        theme,
        exchangeRates: {
          AED: 1,
          INR: Math.max(0.0001, Number(rates.INR) || 0.04376),
          USD: Math.max(0.01, Number(rates.USD) || 3.6725),
          EUR: Math.max(0.01, Number(rates.EUR) || 3.98),
          GBP: Math.max(0.01, Number(rates.GBP) || 4.66),
        },
        notifications,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleFetchLive = async () => {
    if (fetchingRates) return;
    setFetchingRates(true);
    try {
      await refreshLiveExchangeRates();
    } finally {
      setFetchingRates(false);
    }
  };

  const toggleThemeInstant = async (next: 'dark' | 'light') => {
    setTheme(next);
    await updatePreferences({ theme: next });
  };

  const aedToInrPreview =
    Number(rates.INR) > 0 ? (1 / Number(rates.INR)).toFixed(2) : '22.85';

  const currentSummary = computePeriodMetrics(
    transactions,
    preferences?.primaryCurrency ?? 'AED',
    preferences?.exchangeRates ?? { AED: 1, INR: 0.04376, USD: 3.6725, EUR: 3.98, GBP: 4.66 },
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Settings & Preferences
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage currency rates, theme, financial month cycle, notifications, and exports
        </p>
      </div>

      {/* Profile Card */}
      <div className="glass-card-hero rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Profile'}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl object-cover border border-emerald-500/30 shrink-0 shadow-md"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center font-display font-bold text-xl shrink-0">
              {(user?.displayName || 'K')[0]}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-semibold text-slate-900 dark:text-white truncate">
              {user?.displayName || 'KHARCHA User'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
              {user?.email}
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
              Private Firestore Vault · Authenticated with Google
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => void logout()}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-rose-500/30 px-4 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 active:scale-[0.98] transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      <form onSubmit={(e) => void handleSaveAll(e)} className="space-y-6">
        {/* Appearance & Regional */}
        <ScrollReveal className="glass-card rounded-2xl p-5 space-y-5">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Regional & Display
          </h3>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">
                Primary Currency
              </label>
              <select
                value={primaryCurrency}
                onChange={(e) => setPrimaryCurrency(e.target.value as CurrencyCode)}
                className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c} — {CURRENCY_META[c].name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Theme</label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl glass-subtle">
                <button
                  type="button"
                  onClick={() => void toggleThemeInstant('dark')}
                  className={`min-h-[38px] inline-flex items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => void toggleThemeInstant('light')}
                  className={`min-h-[38px] inline-flex items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    theme === 'light'
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">
                Monthly Budget Reference ({primaryCurrency})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">
                First Day of Financial Month (1–28)
              </label>
              <input
                type="number"
                min="1"
                max="28"
                value={monthStartDay}
                onChange={(e) => setMonthStartDay(e.target.value)}
                className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">
                Date Format
              </label>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value as DateFormatOption)}
                className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
          </div>
        </ScrollReveal>

        {/* Exchange Rate Settings */}
        <ScrollReveal className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Exchange Rates (Base: AED)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                1 AED ≈ <strong className="font-mono text-emerald-500">₹{aedToInrPreview} INR</strong> ·
                Historical transactions retain the exact rate saved at entry time.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleFetchLive()}
              disabled={fetchingRates}
              className="min-h-[38px] inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${fetchingRates ? 'animate-spin' : ''}`} />
              {fetchingRates ? 'Fetching...' : 'Fetch Live Rates'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(['INR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]).map((code) => (
              <div key={code}>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  1 {code} in AED
                </label>
                <input
                  type="number"
                  step="0.00001"
                  min="0.0001"
                  value={rates[code]}
                  onChange={(e) => setRates((prev) => ({ ...prev, [code]: e.target.value }))}
                  className="w-full min-h-[42px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </ScrollReveal>

        {/* Notifications */}
        <ScrollReveal className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-500" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              In-App Notifications
            </h3>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            {[
              { key: 'budgetWarning80' as const, label: 'Alert when category reaches 80% of budget' },
              { key: 'budgetExceeded100' as const, label: 'Alert when budget exceeds 100%' },
              { key: 'recurringReminders' as const, label: 'Upcoming recurring payment reminders' },
              { key: 'monthlySummary' as const, label: 'Monthly spending insights & comparisons' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-3 rounded-xl glass-subtle p-3 cursor-pointer hover:border-emerald-500/30 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={notifications[item.key]}
                  onChange={(e) =>
                    setNotifications((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="w-4 h-4 rounded accent-emerald-500"
                />
                <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {item.label}
                </span>
              </label>
            ))}
          </div>
        </ScrollReveal>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            onClick={(e) => triggerRipple(e)}
            className="ripple-surface btn-emerald-glow min-h-[46px] inline-flex items-center gap-2 rounded-xl px-6 text-sm font-semibold text-slate-950 disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving Preferences...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Full Data Export */}
      <ScrollReveal className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Export Your Financial Archive
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Download all {transactions.length} recorded transactions with original currencies and frozen rates.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              exportTransactionsToCSV(
                transactions,
                wallets,
                preferences?.primaryCurrency ?? 'AED',
                preferences?.exchangeRates ?? { AED: 1, INR: 0.04376, USD: 3.6725, EUR: 3.98, GBP: 4.66 },
              )
            }
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl glass-subtle px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/30 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportTransactionsToExcel(
                transactions,
                wallets,
                preferences?.primaryCurrency ?? 'AED',
                preferences?.exchangeRates ?? { AED: 1, INR: 0.04376, USD: 3.6725, EUR: 3.98, GBP: 4.66 },
              )
            }
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl glass-subtle px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/30 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={() =>
              exportTransactionsToPDF(
                transactions,
                wallets,
                preferences?.primaryCurrency ?? 'AED',
                preferences?.exchangeRates ?? { AED: 1, INR: 0.04376, USD: 3.6725, EUR: 3.98, GBP: 4.66 },
                {
                  income: currentSummary.income,
                  expenses: currentSummary.expenses,
                  savings: currentSummary.savings,
                  periodLabel: 'Full History',
                },
              )
            }
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-3.5 text-xs font-semibold active:scale-[0.98] transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            PDF Statement
          </button>
        </div>
      </ScrollReveal>
    </div>
  );
};
