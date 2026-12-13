import { CurrencyCode, Transaction } from '../types/finance';

// Value of 1 unit of each currency expressed in AED
export const DEFAULT_EXCHANGE_RATES_TO_AED: Record<CurrencyCode, number> = {
  AED: 1,
  INR: 0.04376, // ~ 1 AED = 22.85 INR
  USD: 3.6725,
  EUR: 3.98,
  GBP: 4.66,
};

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; name: string; locale: string; decimals: number }
> = {
  AED: { symbol: 'AED', name: 'UAE Dirham', locale: 'en-AE', decimals: 2 },
  INR: { symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', decimals: 2 },
  USD: { symbol: '$', name: 'US Dollar', locale: 'en-US', decimals: 2 },
  EUR: { symbol: '€', name: 'Euro', locale: 'en-IE', decimals: 2 },
  GBP: { symbol: '£', name: 'British Pound', locale: 'en-GB', decimals: 2 },
};

export function formatMoney(
  amount: number,
  currency: CurrencyCode = 'AED',
  options?: { compact?: boolean; showSign?: boolean },
): string {
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.AED;
  const safeVal = Number.isFinite(amount) ? amount : 0;
  const absVal = Math.abs(safeVal);

  let formatted: string;
  if (options?.compact && absVal >= 1000) {
    formatted = new Intl.NumberFormat(meta.locale, {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(absVal);
  } else {
    formatted = new Intl.NumberFormat(meta.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(absVal);
  }

  const prefix =
    currency === 'AED' ? 'AED ' : meta.symbol;
  const sign =
    safeVal < 0 ? '-' : options?.showSign && safeVal > 0 ? '+' : '';

  return `${sign}${prefix}${formatted}`;
}

export function convertCurrency(
  amount: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  ratesToAED: Record<CurrencyCode, number>,
): number {
  if (!Number.isFinite(amount) || amount === 0) return 0;
  if (fromCurrency === toCurrency) return Number(amount.toFixed(2));
  const fromRate = ratesToAED[fromCurrency] || DEFAULT_EXCHANGE_RATES_TO_AED[fromCurrency] || 1;
  const toRate = ratesToAED[toCurrency] || DEFAULT_EXCHANGE_RATES_TO_AED[toCurrency] || 1;
  const inAED = amount * fromRate;
  return Number((inAED / toRate).toFixed(2));
}

export function getRateBetween(
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  ratesToAED: Record<CurrencyCode, number>,
): number {
  if (fromCurrency === toCurrency) return 1;
  const fromRate = ratesToAED[fromCurrency] || DEFAULT_EXCHANGE_RATES_TO_AED[fromCurrency] || 1;
  const toRate = ratesToAED[toCurrency] || DEFAULT_EXCHANGE_RATES_TO_AED[toCurrency] || 1;
  return Number((fromRate / toRate).toFixed(6));
}

export function computeTransactionSnapshot(
  amount: number,
  txCurrency: CurrencyCode,
  primaryCurrency: CurrencyCode,
  ratesToAED: Record<CurrencyCode, number>,
  customRateToAED?: number,
) {
  const rateToAED =
    customRateToAED && customRateToAED > 0
      ? customRateToAED
      : ratesToAED[txCurrency] || DEFAULT_EXCHANGE_RATES_TO_AED[txCurrency] || 1;
  const primaryToAED =
    ratesToAED[primaryCurrency] || DEFAULT_EXCHANGE_RATES_TO_AED[primaryCurrency] || 1;

  const amountInAED = Number(Math.max(0.01, amount * rateToAED).toFixed(4));
  const rateToPrimary =
    txCurrency === primaryCurrency ? 1 : Number((rateToAED / primaryToAED).toFixed(6));
  const amountInPrimary =
    txCurrency === primaryCurrency
      ? Number(amount.toFixed(2))
      : Number(Math.max(0.01, amount * rateToPrimary).toFixed(2));

  return {
    exchangeRateToAED: Number(rateToAED.toFixed(6)),
    amountInAED,
    primaryCurrencyAtTx: primaryCurrency,
    exchangeRateToPrimary: rateToPrimary,
    amountInPrimary,
  };
}

/**
 * Returns the historical converted amount for a transaction in the user's primary currency.
 * Never alters historical values when rates update unless the user switched global primary currency.
 */
export function getTransactionPrimaryAmount(
  tx: Transaction,
  currentPrimaryCurrency: CurrencyCode,
  currentRatesToAED: Record<CurrencyCode, number>,
): number {
  if (tx.primaryCurrencyAtTx === currentPrimaryCurrency) {
    return tx.amountInPrimary;
  }
  if (tx.currency === currentPrimaryCurrency) {
    return tx.amount;
  }
  const primaryRateToAED =
    currentRatesToAED[currentPrimaryCurrency] ||
    DEFAULT_EXCHANGE_RATES_TO_AED[currentPrimaryCurrency] ||
    1;
  return Number((tx.amountInAED / primaryRateToAED).toFixed(2));
}

export async function fetchLiveExchangeRatesToAED(): Promise<Record<CurrencyCode, number>> {
  const response = await fetch('https://open.er-api.com/v6/latest/AED');
  if (!response.ok) {
    throw new Error('Exchange rate service unavailable');
  }
  const json = (await response.json()) as {
    result?: string;
    rates?: Record<string, number>;
  };
  if (json.result !== 'success' || !json.rates) {
    throw new Error('Unexpected exchange rate payload');
  }
  const r = json.rates;
  const toAED = (code: CurrencyCode): number => {
    if (code === 'AED') return 1;
    const perAED = r[code];
    if (!perAED || perAED <= 0) return DEFAULT_EXCHANGE_RATES_TO_AED[code];
    return Number((1 / perAED).toFixed(6));
  };

  return {
    AED: 1,
    INR: toAED('INR'),
    USD: toAED('USD'),
    EUR: toAED('EUR'),
    GBP: toAED('GBP'),
  };
}
