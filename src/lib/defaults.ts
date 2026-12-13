import {
  Briefcase,
  Building2,
  Bus,
  Car,
  CreditCard,
  Film,
  Fuel,
  HeartPulse,
  Home,
  Laptop,
  Plane,
  Receipt,
  Repeat,
  RotateCcw,
  Send,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  TrainFront,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { CurrencyCode, UserPreferences } from '../types/finance';
import { DEFAULT_EXCHANGE_RATES_TO_AED } from './currency';

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  'shopping-cart': ShoppingCart,
  car: Car,
  train: TrainFront,
  bus: Bus,
  fuel: Fuel,
  home: Home,
  'shopping-bag': ShoppingBag,
  'heart-pulse': HeartPulse,
  smartphone: Smartphone,
  film: Film,
  sparkles: Sparkles,
  plane: Plane,
  repeat: Repeat,
  send: Send,
  receipt: Receipt,
  briefcase: Briefcase,
  laptop: Laptop,
  building: Building2,
  'rotate-ccw': RotateCcw,
  wallet: Wallet,
  zap: Zap,
  'credit-card': CreditCard,
};

export const ICON_CHOICES = Object.keys(CATEGORY_ICONS);

export interface DefaultCategorySeed {
  id: string;
  name: string;
  type: 'expense' | 'income';
  icon: string;
  color: string;
}

export const DEFAULT_EXPENSE_CATEGORIES: DefaultCategorySeed[] = [
  { id: 'cat_food', name: 'Food & Dining', type: 'expense', icon: 'utensils', color: '#F59E0B' },
  { id: 'cat_groceries', name: 'Groceries', type: 'expense', icon: 'shopping-cart', color: '#10B981' },
  { id: 'cat_transport', name: 'Transportation', type: 'expense', icon: 'car', color: '#3B82F6' },
  { id: 'cat_nol', name: 'Metro / Nol', type: 'expense', icon: 'train', color: '#06B6D4' },
  { id: 'cat_taxi', name: 'Taxi', type: 'expense', icon: 'car', color: '#F97316' },
  { id: 'cat_salik', name: 'Salik', type: 'expense', icon: 'fuel', color: '#EAB308' },
  { id: 'cat_rent', name: 'Accommodation / Rent', type: 'expense', icon: 'home', color: '#8B5CF6' },
  { id: 'cat_shopping', name: 'Shopping', type: 'expense', icon: 'shopping-bag', color: '#EC4899' },
  { id: 'cat_healthcare', name: 'Healthcare', type: 'expense', icon: 'heart-pulse', color: '#EF4444' },
  { id: 'cat_mobile', name: 'Mobile & Internet', type: 'expense', icon: 'smartphone', color: '#6366F1' },
  { id: 'cat_entertainment', name: 'Entertainment', type: 'expense', icon: 'film', color: '#A855F7' },
  { id: 'cat_personal', name: 'Personal Care', type: 'expense', icon: 'sparkles', color: '#14B8A6' },
  { id: 'cat_travel', name: 'Travel', type: 'expense', icon: 'plane', color: '#0EA5E9' },
  { id: 'cat_subscriptions', name: 'Subscriptions', type: 'expense', icon: 'repeat', color: '#64748B' },
  { id: 'cat_remittance', name: 'Remittance to India', type: 'expense', icon: 'send', color: '#059669' },
  { id: 'cat_other_exp', name: 'Other', type: 'expense', icon: 'receipt', color: '#78716C' },
];

export const DEFAULT_INCOME_CATEGORIES: DefaultCategorySeed[] = [
  { id: 'cat_salary', name: 'Salary', type: 'income', icon: 'briefcase', color: '#10B981' },
  { id: 'cat_freelance', name: 'Freelance', type: 'income', icon: 'laptop', color: '#06B6D4' },
  { id: 'cat_business', name: 'Business Income', type: 'income', icon: 'building', color: '#3B82F6' },
  { id: 'cat_refund', name: 'Refund', type: 'income', icon: 'rotate-ccw', color: '#F59E0B' },
  { id: 'cat_other_inc', name: 'Other Income', type: 'income', icon: 'wallet', color: '#8B5CF6' },
];

export const COLOR_SWATCHES = [
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#F59E0B',
  '#EF4444',
  '#14B8A6',
  '#64748B',
];

export function buildDefaultPreferences(
  userId: string,
  primaryCurrency: CurrencyCode = 'AED',
  monthlyBudget: number = 8000,
): UserPreferences {
  return {
    userId,
    primaryCurrency,
    exchangeRates: { ...DEFAULT_EXCHANGE_RATES_TO_AED },
    theme: 'dark',
    monthlyBudget,
    financialMonthStartDay: 1,
    dateFormat: 'DD/MM/YYYY',
    notifications: {
      budgetWarning80: true,
      budgetExceeded100: true,
      recurringReminders: true,
      monthlySummary: true,
    },
    onboardingCompleted: true,
  };
}
