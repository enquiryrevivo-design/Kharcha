export type CurrencyCode = 'AED' | 'INR' | 'USD' | 'EUR' | 'GBP';

export type TransactionType = 'expense' | 'income' | 'transfer';

export type PaymentMethod =
  | 'cash'
  | 'debit_card'
  | 'credit_card'
  | 'bank_transfer'
  | 'upi'
  | 'other';

export type WalletType = 'cash' | 'bank' | 'debit' | 'credit' | 'other';

export type BudgetScope = 'monthly_overall' | 'weekly_overall' | 'category';

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type DateFormatOption = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export type DatePreset = 'today' | 'this_week' | 'this_month' | 'last_month' | 'custom';

export type NavSection =
  | 'dashboard'
  | 'transactions'
  | 'wallets'
  | 'cards'
  | 'subscriptions'
  | 'budgets'
  | 'recurring'
  | 'goals'
  | 'analytics'
  | 'settings';

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['AED', 'INR', 'USD', 'EUR', 'GBP'];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  debit_card: 'Debit Card',
  credit_card: 'Credit Card',
  bank_transfer: 'Bank Transfer',
  upi: 'UPI',
  other: 'Other',
};

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: 'Cash Wallet',
  bank: 'Bank Account',
  debit: 'Debit Card',
  credit: 'Credit Card',
  other: 'Other Wallet',
};

export const FIELD_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  WALLET_NAME_MAX: 60,
  CATEGORY_NAME_MAX: 50,
  TX_DESC_MAX: 240,
  TX_MERCHANT_MAX: 100,
  REC_TITLE_MAX: 100,
  GOAL_NAME_MAX: 80,
  CARD_NICKNAME_MAX: 40,
  CARD_HOLDER_MAX: 80,
  CARD_LAST4_PATTERN: /^[0-9]{4}$/,
  SUB_NAME_MAX: 80,
  SUB_PROVIDER_MAX: 80,
  SUB_PAYMENT_NICK_MAX: 60,
  SUB_URL_MAX: 240,
  SUB_NOTES_MAX: 400,
  SUB_CANCEL_NOTES_MAX: 300,
} as const;

export interface NotificationPrefs {
  budgetWarning80: boolean;
  budgetExceeded100: boolean;
  recurringReminders: boolean;
  monthlySummary: boolean;
}

export interface UserPreferences {
  userId: string;
  primaryCurrency: CurrencyCode;
  exchangeRates: Record<CurrencyCode, number>;
  theme: 'dark' | 'light';
  monthlyBudget: number;
  financialMonthStartDay: number;
  dateFormat: DateFormatOption;
  notifications: NotificationPrefs;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Wallet {
  id: string;
  userId: string;
  name: string;
  type: WalletType;
  currency: CurrencyCode;
  openingBalance: number;
  creditLimit?: number;
  color: string;
  isArchived: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ComputedWallet extends Wallet {
  currentBalance: number;
  balanceInPrimary: number;
  transactionCount: number;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: 'expense' | 'income';
  icon: string;
  color: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  exchangeRateToAED: number;
  amountInAED: number;
  primaryCurrencyAtTx: CurrencyCode;
  exchangeRateToPrimary: number;
  amountInPrimary: number;
  categoryId: string;
  categoryName: string;
  walletId: string;
  toWalletId?: string;
  paymentMethod: PaymentMethod;
  date: string;
  timestampMs: number;
  description: string;
  merchant?: string;
  recurringId?: string;
  recurringOccurrenceDate?: string;
  subscriptionId?: string;
  subscriptionBillingPeriod?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Budget {
  id: string;
  userId: string;
  scope: BudgetScope;
  categoryId?: string;
  categoryName?: string;
  period: 'monthly' | 'weekly';
  amount: number;
  currency: CurrencyCode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RecurringTransaction {
  id: string;
  userId: string;
  title: string;
  type: 'expense' | 'income';
  amount: number;
  currency: CurrencyCode;
  categoryId: string;
  categoryName: string;
  walletId: string;
  paymentMethod: PaymentMethod;
  frequency: RecurringFrequency;
  startDate: string;
  nextDueDate: string;
  lastGeneratedDate?: string;
  merchant?: string;
  notes?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  currency: CurrencyCode;
  targetDate: string;
  category: string;
  color: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CardType = 'debit' | 'credit' | 'prepaid';
export type CardNetwork = 'visa' | 'mastercard' | 'rupay' | 'other';
export type CardAccentTheme = 'emerald' | 'obsidian' | 'cobalt' | 'gold';

export const CARD_TYPE_LABELS: Record<CardType, string> = {
  debit: 'Debit Card',
  credit: 'Credit Card',
  prepaid: 'Prepaid Card',
};

export const CARD_NETWORK_LABELS: Record<CardNetwork, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  rupay: 'RuPay',
  other: 'Other',
};

export interface DisplayCard {
  id: string;
  userId: string;
  nickname?: string;
  cardholderName: string;
  cardType: CardType;
  network: CardNetwork;
  lastFourDigits: string;
  expiryMonth: number;
  expiryYear: number;
  accentTheme?: CardAccentTheme;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SubscriptionCategory =
  | 'streaming'
  | 'music'
  | 'mobile_internet'
  | 'software'
  | 'cloud_storage'
  | 'ai_services'
  | 'gym_fitness'
  | 'entertainment'
  | 'memberships'
  | 'other';

export type SubscriptionFrequency =
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'half_yearly'
  | 'yearly'
  | 'custom';

export type SubscriptionIntervalUnit = 'days' | 'weeks' | 'months' | 'years';
export type SubscriptionStatus = 'active' | 'paused' | 'cancelled';

export interface SubscriptionBillingInterval {
  count: number;
  unit: SubscriptionIntervalUnit;
}

export interface SubscriptionReminderSettings {
  sevenDaysBefore: boolean;
  threeDaysBefore: boolean;
  oneDayBefore: boolean;
  onBillingDate: boolean;
  browserNotifications: boolean;
}

export interface Subscription {
  id: string;
  userId: string;
  name: string;
  provider: string;
  category: SubscriptionCategory;
  amount: number;
  currency: CurrencyCode;
  billingFrequency: SubscriptionFrequency;
  billingInterval: SubscriptionBillingInterval;
  nextBillingDate: string;
  paymentMethod: PaymentMethod;
  walletId: string;
  cardId?: string;
  paymentNickname?: string;
  websiteUrl?: string;
  notes?: string;
  reminderSettings: SubscriptionReminderSettings;
  status: SubscriptionStatus;
  cancellationDate?: string;
  expiryDate?: string;
  cancellationNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubscriptionPayment {
  id: string;
  userId: string;
  subscriptionId: string;
  subscriptionName: string;
  provider: string;
  billingPeriod: string;
  paidDate: string;
  paidAtMs: number;
  amount: number;
  currency: CurrencyCode;
  exchangeRateToAED: number;
  amountInAED: number;
  primaryCurrencyAtTx: CurrencyCode;
  exchangeRateToPrimary: number;
  amountInPrimary: number;
  walletId: string;
  paymentMethod: PaymentMethod;
  paymentNickname?: string;
  transactionId: string;
  notes?: string;
  status: 'paid';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const SUBSCRIPTION_CATEGORY_META: Record<
  SubscriptionCategory,
  { label: string; color: string }
> = {
  streaming: { label: 'Streaming', color: '#10B981' },
  music: { label: 'Music', color: '#06B6D4' },
  mobile_internet: { label: 'Mobile & Internet', color: '#3B82F6' },
  software: { label: 'Software', color: '#8B5CF6' },
  cloud_storage: { label: 'Cloud Storage', color: '#0EA5E9' },
  ai_services: { label: 'AI Services', color: '#14B8A6' },
  gym_fitness: { label: 'Gym & Fitness', color: '#F59E0B' },
  entertainment: { label: 'Entertainment', color: '#EC4899' },
  memberships: { label: 'Memberships', color: '#6366F1' },
  other: { label: 'Other', color: '#64748B' },
};

export const SUBSCRIPTION_FREQUENCY_LABELS: Record<SubscriptionFrequency, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  half_yearly: 'Half-yearly',
  yearly: 'Yearly',
  custom: 'Custom',
};

export interface AppNotification {
  id: string;
  level: 'warning' | 'danger' | 'info' | 'success';
  title: string;
  message: string;
  actionView?: NavSection;
}
