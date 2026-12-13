import {
  Category,
  CurrencyCode,
  SUBSCRIPTION_FREQUENCY_LABELS,
  Subscription,
  SubscriptionBillingInterval,
  SubscriptionCategory,
  SubscriptionFrequency,
  SubscriptionPayment,
} from '../types/finance';
import { DEFAULT_EXCHANGE_RATES_TO_AED } from './currency';
import { toLocalDateInput } from './dateUtils';

export interface SubscriptionQuickPreset {
  id: string;
  name: string;
  provider: string;
  category: SubscriptionCategory;
  billingFrequency: SubscriptionFrequency;
  suggestedAmount: number;
  currency: CurrencyCode;
  websiteUrl: string;
  accentColor: string;
}

export const SUBSCRIPTION_QUICK_PRESETS: SubscriptionQuickPreset[] = [
  {
    id: 'etisalat',
    name: 'e& Postpaid / Home',
    provider: 'Etisalat / e&',
    category: 'mobile_internet',
    billingFrequency: 'monthly',
    suggestedAmount: 299,
    currency: 'AED',
    websiteUrl: 'https://www.etisalat.ae',
    accentColor: '#10B981',
  },
  {
    id: 'du',
    name: 'du Mobile & Home',
    provider: 'du',
    category: 'mobile_internet',
    billingFrequency: 'monthly',
    suggestedAmount: 249,
    currency: 'AED',
    websiteUrl: 'https://www.du.ae',
    accentColor: '#06B6D4',
  },
  {
    id: 'virgin_mobile',
    name: 'Virgin Mobile Plan',
    provider: 'Virgin Mobile',
    category: 'mobile_internet',
    billingFrequency: 'monthly',
    suggestedAmount: 105,
    currency: 'AED',
    websiteUrl: 'https://www.virginmobile.ae',
    accentColor: '#EF4444',
  },
  {
    id: 'netflix',
    name: 'Netflix',
    provider: 'Netflix',
    category: 'streaming',
    billingFrequency: 'monthly',
    suggestedAmount: 56,
    currency: 'AED',
    websiteUrl: 'https://www.netflix.com',
    accentColor: '#E11D48',
  },
  {
    id: 'spotify',
    name: 'Spotify Premium',
    provider: 'Spotify',
    category: 'music',
    billingFrequency: 'monthly',
    suggestedAmount: 22.99,
    currency: 'AED',
    websiteUrl: 'https://www.spotify.com',
    accentColor: '#10B981',
  },
  {
    id: 'youtube_premium',
    name: 'YouTube Premium',
    provider: 'YouTube',
    category: 'streaming',
    billingFrequency: 'monthly',
    suggestedAmount: 26.99,
    currency: 'AED',
    websiteUrl: 'https://www.youtube.com/premium',
    accentColor: '#F43F5E',
  },
  {
    id: 'amazon_prime',
    name: 'Amazon Prime UAE',
    provider: 'Amazon',
    category: 'memberships',
    billingFrequency: 'monthly',
    suggestedAmount: 16,
    currency: 'AED',
    websiteUrl: 'https://www.amazon.ae/prime',
    accentColor: '#0EA5E9',
  },
  {
    id: 'google_one',
    name: 'Google One',
    provider: 'Google',
    category: 'cloud_storage',
    billingFrequency: 'monthly',
    suggestedAmount: 7.49,
    currency: 'AED',
    websiteUrl: 'https://one.google.com',
    accentColor: '#3B82F6',
  },
  {
    id: 'icloud',
    name: 'iCloud+',
    provider: 'Apple',
    category: 'cloud_storage',
    billingFrequency: 'monthly',
    suggestedAmount: 10.99,
    currency: 'AED',
    websiteUrl: 'https://www.apple.com/icloud/',
    accentColor: '#38BDF8',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT Plus',
    provider: 'OpenAI',
    category: 'ai_services',
    billingFrequency: 'monthly',
    suggestedAmount: 20,
    currency: 'USD',
    websiteUrl: 'https://chatgpt.com',
    accentColor: '#14B8A6',
  },
];

export function getDefaultIntervalForFrequency(
  frequency: SubscriptionFrequency,
): SubscriptionBillingInterval {
  switch (frequency) {
    case 'weekly':
      return { count: 1, unit: 'weeks' };
    case 'monthly':
      return { count: 1, unit: 'months' };
    case 'quarterly':
      return { count: 3, unit: 'months' };
    case 'half_yearly':
      return { count: 6, unit: 'months' };
    case 'yearly':
      return { count: 1, unit: 'years' };
    case 'custom':
    default:
      return { count: 1, unit: 'months' };
  }
}

export function formatFrequencyLabel(
  frequency: SubscriptionFrequency,
  interval?: SubscriptionBillingInterval,
): string {
  if (frequency !== 'custom') {
    return SUBSCRIPTION_FREQUENCY_LABELS[frequency] || 'Monthly';
  }
  const safeCount = Math.max(1, Math.trunc(interval?.count || 1));
  const unit = interval?.unit || 'months';
  const singular = unit.endsWith('s') ? unit.slice(0, -1) : unit;
  return safeCount === 1 ? `Every ${singular}` : `Every ${safeCount} ${unit}`;
}

export function getMonthlyEquivalent(
  amount: number,
  frequency: SubscriptionFrequency,
  interval?: SubscriptionBillingInterval,
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  switch (frequency) {
    case 'weekly':
      return Number(((amount * 52) / 12).toFixed(2));
    case 'monthly':
      return Number(amount.toFixed(2));
    case 'quarterly':
      return Number((amount / 3).toFixed(2));
    case 'half_yearly':
      return Number((amount / 6).toFixed(2));
    case 'yearly':
      return Number((amount / 12).toFixed(2));
    case 'custom': {
      const count = Math.max(1, Math.trunc(interval?.count || 1));
      const unit = interval?.unit || 'months';
      if (unit === 'days') return Number(((amount * (365 / count)) / 12).toFixed(2));
      if (unit === 'weeks') return Number(((amount * (52 / count)) / 12).toFixed(2));
      if (unit === 'months') return Number((amount / count).toFixed(2));
      return Number((amount / (count * 12)).toFixed(2));
    }
    default:
      return Number(amount.toFixed(2));
  }
}

export function getYearlyEquivalent(
  amount: number,
  frequency: SubscriptionFrequency,
  interval?: SubscriptionBillingInterval,
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  switch (frequency) {
    case 'weekly':
      return Number((amount * 52).toFixed(2));
    case 'monthly':
      return Number((amount * 12).toFixed(2));
    case 'quarterly':
      return Number((amount * 4).toFixed(2));
    case 'half_yearly':
      return Number((amount * 2).toFixed(2));
    case 'yearly':
      return Number(amount.toFixed(2));
    case 'custom': {
      const count = Math.max(1, Math.trunc(interval?.count || 1));
      const unit = interval?.unit || 'months';
      if (unit === 'days') return Number((amount * (365 / count)).toFixed(2));
      if (unit === 'weeks') return Number((amount * (52 / count)).toFixed(2));
      if (unit === 'months') return Number((amount * (12 / count)).toFixed(2));
      return Number((amount / count).toFixed(2));
    }
    default:
      return Number((amount * 12).toFixed(2));
  }
}

export function advanceSubscriptionDate(
  dateStr: string,
  frequency: SubscriptionFrequency,
  interval?: SubscriptionBillingInterval,
): string {
  const parts = dateStr.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return toLocalDateInput(new Date());
  }

  const effectiveInterval =
    frequency === 'custom' && interval
      ? { count: Math.max(1, Math.trunc(interval.count || 1)), unit: interval.unit || 'months' }
      : getDefaultIntervalForFrequency(frequency);

  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const targetDay = parts[2];

  if (effectiveInterval.unit === 'days') {
    d.setDate(d.getDate() + effectiveInterval.count);
  } else if (effectiveInterval.unit === 'weeks') {
    d.setDate(d.getDate() + effectiveInterval.count * 7);
  } else if (effectiveInterval.unit === 'months') {
    d.setMonth(d.getMonth() + effectiveInterval.count, 1);
    const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(targetDay, daysInMonth));
  } else if (effectiveInterval.unit === 'years') {
    const targetMonth = parts[1] - 1;
    d.setFullYear(d.getFullYear() + effectiveInterval.count, targetMonth, 1);
    const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(targetDay, daysInMonth));
  }

  return toLocalDateInput(d);
}

export function getDaysUntilDate(targetDateStr: string, todayDateStr: string = toLocalDateInput()): number {
  const tParts = targetDateStr.slice(0, 10).split('-').map(Number);
  const cParts = todayDateStr.slice(0, 10).split('-').map(Number);
  if (
    tParts.length !== 3 ||
    cParts.length !== 3 ||
    tParts.some(Number.isNaN) ||
    cParts.some(Number.isNaN)
  ) {
    return 0;
  }
  const targetUtc = Date.UTC(tParts[0], tParts[1] - 1, tParts[2]);
  const currentUtc = Date.UTC(cParts[0], cParts[1] - 1, cParts[2]);
  return Math.round((targetUtc - currentUtc) / 86400000);
}

export function buildSubscriptionPaymentId(subscriptionId: string, billingPeriod: string): string {
  const cleanSub = subscriptionId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 80);
  const cleanPeriod = billingPeriod.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);
  return `subpay_${cleanSub}_${cleanPeriod}`.slice(0, 128);
}

export function buildSubscriptionTxId(subscriptionId: string, billingPeriod: string): string {
  const cleanSub = subscriptionId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 80);
  const cleanPeriod = billingPeriod.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);
  return `subtx_${cleanSub}_${cleanPeriod}`.slice(0, 128);
}

export function normalizeOptionalHttpUrl(rawUrl?: string): string | undefined {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return undefined;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(candidate)) {
    return undefined;
  }
  return candidate.slice(0, 240);
}

export function getSubscriptionOccurrencesInMonth(
  sub: Subscription,
  year: number,
  monthIndex: number,
): string[] {
  if (sub.status !== 'active' || !sub.nextBillingDate) return [];
  const pad = (n: number) => String(n).padStart(2, '0');
  const monthPrefix = `${year}-${pad(monthIndex + 1)}`;
  const monthEnd = `${monthPrefix}-${pad(new Date(year, monthIndex + 1, 0).getDate())}`;

  const dates: string[] = [];
  let cursor = sub.nextBillingDate.slice(0, 10);
  if (cursor > monthEnd) return [];

  for (let i = 0; i < 64; i += 1) {
    if (cursor > monthEnd) break;
    if (cursor.startsWith(monthPrefix)) {
      dates.push(cursor);
    }
    const next = advanceSubscriptionDate(cursor, sub.billingFrequency, sub.billingInterval);
    if (next <= cursor) break;
    cursor = next;
  }

  return dates;
}

export function getSubscriptionPaymentPrimaryAmount(
  payment: SubscriptionPayment,
  currentPrimaryCurrency: CurrencyCode,
  currentRatesToAED: Record<CurrencyCode, number>,
): number {
  if (payment.primaryCurrencyAtTx === currentPrimaryCurrency) {
    return payment.amountInPrimary;
  }
  if (payment.currency === currentPrimaryCurrency) {
    return payment.amount;
  }
  const primaryRateToAED =
    currentRatesToAED[currentPrimaryCurrency] ||
    DEFAULT_EXCHANGE_RATES_TO_AED[currentPrimaryCurrency] ||
    1;
  return Number((payment.amountInAED / primaryRateToAED).toFixed(2));
}

export function resolveLinkedExpenseCategory(
  subCategory: SubscriptionCategory,
  categories: Category[],
): { categoryId: string; categoryName: string } {
  const expenseCats = categories.filter((c) => c.type === 'expense');
  if (subCategory === 'mobile_internet') {
    const mobile =
      expenseCats.find((c) => c.id === 'cat_mobile') ||
      expenseCats.find((c) => c.name.toLowerCase().includes('mobile'));
    if (mobile) return { categoryId: mobile.id, categoryName: mobile.name };
  }
  if (subCategory === 'entertainment') {
    const ent =
      expenseCats.find((c) => c.id === 'cat_entertainment') ||
      expenseCats.find((c) => c.name.toLowerCase().includes('entertainment'));
    if (ent) return { categoryId: ent.id, categoryName: ent.name };
  }
  const subCat =
    expenseCats.find((c) => c.id === 'cat_subscriptions') ||
    expenseCats.find((c) => c.name.toLowerCase().includes('subscription')) ||
    expenseCats[0];
  if (subCat) {
    return { categoryId: subCat.id, categoryName: subCat.name };
  }
  return { categoryId: 'cat_subscriptions', categoryName: 'Subscriptions' };
}

export function getProviderInitials(provider: string, name: string): string {
  const source = (provider || name || 'S').trim();
  const words = source.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
