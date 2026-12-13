import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  Budget,
  CardAccentTheme,
  CardNetwork,
  CardType,
  Category,
  ComputedWallet,
  CurrencyCode,
  DisplayCard,
  FIELD_LIMITS,
  PaymentMethod,
  RecurringFrequency,
  RecurringTransaction,
  SavingsGoal,
  Subscription,
  SubscriptionBillingInterval,
  SubscriptionCategory,
  SubscriptionFrequency,
  SubscriptionPayment,
  SubscriptionReminderSettings,
  SubscriptionStatus,
  Transaction,
  TransactionType,
  UserPreferences,
  UserProfile,
  Wallet,
  WalletType,
} from '../types/finance';
import {
  computeBudgetStatuses,
  computeWalletsWithBalances,
  generateNotificationsAndInsights,
  type BudgetStatus,
} from '../lib/accounting';
import {
  computeTransactionSnapshot,
  DEFAULT_EXCHANGE_RATES_TO_AED,
  fetchLiveExchangeRatesToAED,
} from '../lib/currency';
import {
  buildDefaultPreferences,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
} from '../lib/defaults';
import { advanceRecurringDate, toLocalDateInput } from '../lib/dateUtils';
import {
  advanceSubscriptionDate,
  buildSubscriptionPaymentId,
  buildSubscriptionTxId,
  getDefaultIntervalForFrequency,
  normalizeOptionalHttpUrl,
  resolveLinkedExpenseCategory,
} from '../lib/subscriptions';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface OnboardingPayload {
  primaryCurrency: CurrencyCode;
  monthlyBudget: number;
  cashOpeningBalance: number;
  bankName: string;
  bankOpeningBalance: number;
  includeCreditCard: boolean;
  creditCardName?: string;
  creditLimit?: number;
  financialMonthStartDay: number;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  customRateToAED?: number;
  categoryId: string;
  categoryName: string;
  walletId: string;
  toWalletId?: string;
  paymentMethod: PaymentMethod;
  date: string;
  description: string;
  merchant?: string;
}

interface FinanceContextValue {
  authReady: boolean;
  dataLoading: boolean;
  user: User | null;
  profile: UserProfile | null;
  preferences: UserPreferences | null;
  needsOnboarding: boolean;
  wallets: ComputedWallet[];
  categories: Category[];
  transactions: Transaction[];
  hasMoreTransactions: boolean;
  loadMoreTransactions: () => void;
  budgets: Budget[];
  budgetStatuses: BudgetStatus[];
  recurringTransactions: RecurringTransaction[];
  savingsGoals: SavingsGoal[];
  notifications: ReturnType<typeof generateNotificationsAndInsights>['notifications'];
  insights: string[];
  toasts: ToastMessage[];
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  completeOnboarding: (payload: OnboardingPayload) => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  refreshLiveExchangeRates: () => Promise<void>;
  saveTransaction: (input: TransactionInput, existingId?: string) => Promise<void>;
  deleteTransaction: (txId: string) => Promise<void>;
  saveWallet: (
    input: {
      name: string;
      type: WalletType;
      currency: CurrencyCode;
      openingBalance: number;
      creditLimit?: number;
      color: string;
      isArchived?: boolean;
    },
    existingId?: string,
  ) => Promise<void>;
  deleteWallet: (walletId: string) => Promise<void>;
  saveCategory: (
    input: { name: string; type: 'expense' | 'income'; icon: string; color: string },
    existingId?: string,
  ) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  saveBudget: (
    input: {
      scope: Budget['scope'];
      categoryId?: string;
      categoryName?: string;
      period: Budget['period'];
      amount: number;
      currency: CurrencyCode;
    },
    existingId?: string,
  ) => Promise<void>;
  deleteBudget: (budgetId: string) => Promise<void>;
  saveRecurring: (
    input: {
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
      merchant?: string;
      notes?: string;
      isActive: boolean;
    },
    existingId?: string,
  ) => Promise<void>;
  deleteRecurring: (recId: string) => Promise<void>;
  processRecurringNow: (rec: RecurringTransaction) => Promise<void>;
  saveSavingsGoal: (
    input: {
      name: string;
      targetAmount: number;
      currentAmount: number;
      currency: CurrencyCode;
      targetDate: string;
      category: string;
      color: string;
    },
    existingId?: string,
  ) => Promise<void>;
  contributeToGoal: (goal: SavingsGoal, addedAmount: number) => Promise<void>;
  deleteSavingsGoal: (goalId: string) => Promise<void>;
  cards: DisplayCard[];
  saveCard: (
    input: {
      nickname?: string;
      cardholderName: string;
      cardType: CardType;
      network: CardNetwork;
      lastFourDigits: string;
      expiryMonth: number;
      expiryYear: number;
      accentTheme?: CardAccentTheme;
      isDefault?: boolean;
    },
    existingId?: string,
  ) => Promise<void>;
  setDefaultCard: (cardId: string) => Promise<void>;
  deleteCard: (cardId: string) => Promise<void>;
  subscriptions: Subscription[];
  subscriptionPayments: SubscriptionPayment[];
  saveSubscription: (
    input: {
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
    },
    existingId?: string,
  ) => Promise<void>;
  updateSubscriptionStatus: (
    subscriptionId: string,
    status: SubscriptionStatus,
    cancelDetails?: {
      cancellationDate?: string;
      expiryDate?: string;
      cancellationNotes?: string;
    },
  ) => Promise<void>;
  deleteSubscription: (subscriptionId: string) => Promise<void>;
  markSubscriptionPaid: (input: {
    subscription: Subscription;
    paidDate: string;
    amount: number;
    currency: CurrencyCode;
    walletId: string;
    paymentMethod: PaymentMethod;
    paymentNickname?: string;
    notes?: string;
    billingPeriod: string;
    advanceNextBillingDate?: boolean;
  }) => Promise<boolean>;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

function generateSafeId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${raw}`;
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [dataLoading, setDataLoading] = useState(true);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [rawWallets, setRawWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txLimit, setTxLimit] = useState(500);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [cards, setCards] = useState<DisplayCard[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [subscriptionPayments, setSubscriptionPayments] = useState<SubscriptionPayment[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const processingRecurringRef = useRef(false);

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Auth subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setPreferences(null);
        setPrefsLoaded(false);
        setRawWallets([]);
        setCategories([]);
        setTransactions([]);
        setBudgets([]);
        setRecurringTransactions([]);
        setSavingsGoals([]);
        setCards([]);
        setSubscriptions([]);
        setSubscriptionPayments([]);
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

  // Theme application on <html>
  useEffect(() => {
    const theme = preferences?.theme ?? 'dark';
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0F12' : '#F8FAFC');
    }
  }, [preferences?.theme]);

  // Profile & Preferences Subscriptions (only when authenticated)
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);
    setPrefsLoaded(false);

    const userDocRef = doc(db, 'users', uid);
    const prefsDocRef = doc(db, 'users', uid, 'settings', 'preferences');

    const unsubProfile = onSnapshot(
      userDocRef,
      (snap) => {
        setProfile(snap.exists() ? (snap.data() as UserProfile) : null);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const unsubPrefs = onSnapshot(
      prefsDocRef,
      (snap) => {
        setPreferences(snap.exists() ? (snap.data() as UserPreferences) : null);
        setPrefsLoaded(true);
        setDataLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/settings/preferences`),
    );

    return () => {
      unsubProfile();
      unsubPrefs();
    };
  }, [authReady, uid]);

  // Subcollection Subscriptions (only once authenticated and onboarded)
  const isOnboarded = Boolean(preferences?.onboardingCompleted);
  useEffect(() => {
    if (!authReady || !uid || !isOnboarded) return;

    const unsubWallets = onSnapshot(
      query(collection(db, 'users', uid, 'wallets'), limit(50)),
      (snap) => {
        setRawWallets(snap.docs.map((d) => d.data() as Wallet));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/wallets`),
    );

    const unsubCategories = onSnapshot(
      query(collection(db, 'users', uid, 'categories'), limit(100)),
      (snap) => {
        setCategories(snap.docs.map((d) => d.data() as Category));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/categories`),
    );

    const unsubTx = onSnapshot(
      query(
        collection(db, 'users', uid, 'transactions'),
        orderBy('timestampMs', 'desc'),
        limit(txLimit),
      ),
      (snap) => {
        setTransactions(snap.docs.map((d) => d.data() as Transaction));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/transactions`),
    );

    const unsubBudgets = onSnapshot(
      query(collection(db, 'users', uid, 'budgets'), limit(100)),
      (snap) => {
        setBudgets(snap.docs.map((d) => d.data() as Budget));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/budgets`),
    );

    const unsubRecurring = onSnapshot(
      query(collection(db, 'users', uid, 'recurringTransactions'), limit(100)),
      (snap) => {
        setRecurringTransactions(snap.docs.map((d) => d.data() as RecurringTransaction));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/recurringTransactions`),
    );

    const unsubGoals = onSnapshot(
      query(collection(db, 'users', uid, 'savingsGoals'), limit(50)),
      (snap) => {
        setSavingsGoals(snap.docs.map((d) => d.data() as SavingsGoal));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/savingsGoals`),
    );

    const unsubCards = onSnapshot(
      query(collection(db, 'users', uid, 'cards'), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as DisplayCard);
        list.sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
        setCards(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/cards`),
    );

    const unsubSubscriptions = onSnapshot(
      query(collection(db, 'users', uid, 'subscriptions'), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Subscription);
        list.sort((a, b) => a.nextBillingDate.localeCompare(b.nextBillingDate));
        setSubscriptions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/subscriptions`),
    );

    const unsubSubscriptionPayments = onSnapshot(
      query(
        collection(db, 'users', uid, 'subscriptionPayments'),
        orderBy('paidAtMs', 'desc'),
        limit(250),
      ),
      (snap) => {
        setSubscriptionPayments(snap.docs.map((d) => d.data() as SubscriptionPayment));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/subscriptionPayments`),
    );

    return () => {
      unsubWallets();
      unsubCategories();
      unsubTx();
      unsubBudgets();
      unsubRecurring();
      unsubGoals();
      unsubCards();
      unsubSubscriptions();
      unsubSubscriptionPayments();
    };
  }, [authReady, uid, isOnboarded, txLimit]);

  const effectivePrefs = useMemo(
    () => preferences ?? buildDefaultPreferences(uid ?? 'anon'),
    [preferences, uid],
  );

  // Automatic due recurring transaction processor (duplicate-safe via deterministic txId)
  useEffect(() => {
    if (!uid || !prefsLoaded || !preferences?.onboardingCompleted) return;
    if (recurringTransactions.length === 0 || rawWallets.length === 0) return;
    if (processingRecurringRef.current) return;

    const todayStr = toLocalDateInput(new Date());
    const dueItems = recurringTransactions.filter(
      (r) => r.isActive && r.nextDueDate <= todayStr && r.lastGeneratedDate !== r.nextDueDate,
    );
    if (dueItems.length === 0) return;

    processingRecurringRef.current = true;

    const run = async () => {
      try {
        const batch = writeBatch(db);
        let generatedCount = 0;

        for (const rec of dueItems) {
          const walletExists = rawWallets.some((w) => w.id === rec.walletId);
          if (!walletExists) continue;

          let currentDue = rec.nextDueDate;
          let lastDone = rec.lastGeneratedDate;
          let safetyLoops = 0;

          // Generate up to 6 missed occurrences safely on catch-up
          while (currentDue <= todayStr && safetyLoops < 6) {
            const deterministicTxId = `rec_${rec.id}_${currentDue.replace(/[^0-9]/g, '')}`;
            const alreadyInState = transactions.some(
              (t) =>
                t.id === deterministicTxId ||
                (t.recurringId === rec.id && t.recurringOccurrenceDate === currentDue),
            );

            if (!alreadyInState) {
              const snap = computeTransactionSnapshot(
                rec.amount,
                rec.currency,
                effectivePrefs.primaryCurrency,
                effectivePrefs.exchangeRates,
              );
              const isoDate = `${currentDue}T09:00`;
              const txPayload: Record<string, unknown> = {
                id: deterministicTxId,
                userId: uid,
                type: rec.type,
                amount: Number(rec.amount.toFixed(2)),
                currency: rec.currency,
                ...snap,
                categoryId: rec.categoryId,
                categoryName: rec.categoryName.slice(0, 60),
                walletId: rec.walletId,
                paymentMethod: rec.paymentMethod,
                date: isoDate,
                timestampMs: new Date(isoDate).getTime() || Date.now(),
                description: rec.title.slice(0, FIELD_LIMITS.TX_DESC_MAX),
                recurringId: rec.id,
                recurringOccurrenceDate: currentDue,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              };
              if (rec.merchant) {
                txPayload.merchant = rec.merchant.slice(0, FIELD_LIMITS.TX_MERCHANT_MAX);
              }
              batch.set(doc(db, 'users', uid, 'transactions', deterministicTxId), txPayload);
              generatedCount += 1;
            }

            lastDone = currentDue;
            currentDue = advanceRecurringDate(currentDue, rec.frequency);
            safetyLoops += 1;
          }

          if (lastDone) {
            batch.update(doc(db, 'users', uid, 'recurringTransactions', rec.id), {
              nextDueDate: currentDue,
              lastGeneratedDate: lastDone,
              updatedAt: serverTimestamp(),
            });
          }
        }

        if (generatedCount > 0) {
          await batch.commit();
          showToast(
            `Recorded ${generatedCount} due recurring transaction${generatedCount > 1 ? 's' : ''}.`,
            'info',
          );
        }
      } catch (err) {
        console.error('Recurring processing skipped:', err);
      } finally {
        processingRecurringRef.current = false;
      }
    };

    void run();
  }, [uid, prefsLoaded, preferences?.onboardingCompleted, recurringTransactions, rawWallets, transactions, effectivePrefs, showToast]);

  const wallets = useMemo(
    () => computeWalletsWithBalances(rawWallets, transactions, effectivePrefs),
    [rawWallets, transactions, effectivePrefs],
  );

  const budgetStatuses = useMemo(
    () => computeBudgetStatuses(budgets, transactions, effectivePrefs),
    [budgets, transactions, effectivePrefs],
  );

  const { notifications, insights } = useMemo(
    () =>
      generateNotificationsAndInsights(
        transactions,
        budgetStatuses,
        recurringTransactions,
        effectivePrefs,
        subscriptions,
      ),
    [transactions, budgetStatuses, recurringTransactions, effectivePrefs, subscriptions],
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (!msg.includes('popup-closed-by-user')) {
        showToast(msg, 'error');
      }
      throw err;
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const completeOnboarding = useCallback(
    async (payload: OnboardingPayload) => {
      if (!user) return;
      const userId = user.uid;
      const batch = writeBatch(db);

      const userRootPayload: Record<string, unknown> = {
        uid: userId,
        email: (user.email || 'user@kharcha.app').slice(0, 200),
        displayName: (user.displayName || 'KHARCHA User').slice(0, 120),
        onboardingCompleted: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.photoURL) {
        userRootPayload.photoURL = user.photoURL.slice(0, 500);
      }
      batch.set(doc(db, 'users', userId), userRootPayload);

      const prefsPayload = {
        userId,
        primaryCurrency: payload.primaryCurrency,
        exchangeRates: { ...DEFAULT_EXCHANGE_RATES_TO_AED },
        theme: 'dark',
        monthlyBudget: Math.max(0, Number(payload.monthlyBudget) || 0),
        financialMonthStartDay: Math.max(1, Math.min(28, payload.financialMonthStartDay || 1)),
        dateFormat: 'DD/MM/YYYY',
        notifications: {
          budgetWarning80: true,
          budgetExceeded100: true,
          recurringReminders: true,
          monthlySummary: true,
        },
        onboardingCompleted: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(doc(db, 'users', userId, 'settings', 'preferences'), prefsPayload);

      // Default Cash Wallet
      batch.set(doc(db, 'users', userId, 'wallets', 'wallet_cash'), {
        id: 'wallet_cash',
        userId,
        name: 'Cash Wallet',
        type: 'cash',
        currency: payload.primaryCurrency,
        openingBalance: Number(payload.cashOpeningBalance) || 0,
        color: '#10B981',
        isArchived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Primary Bank Account
      batch.set(doc(db, 'users', userId, 'wallets', 'wallet_bank'), {
        id: 'wallet_bank',
        userId,
        name: (payload.bankName || 'Primary Bank Account').trim().slice(0, 60),
        type: 'bank',
        currency: payload.primaryCurrency,
        openingBalance: Number(payload.bankOpeningBalance) || 0,
        color: '#3B82F6',
        isArchived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Optional Credit Card
      if (payload.includeCreditCard) {
        batch.set(doc(db, 'users', userId, 'wallets', 'wallet_credit'), {
          id: 'wallet_credit',
          userId,
          name: (payload.creditCardName || 'Credit Card').trim().slice(0, 60),
          type: 'credit',
          currency: payload.primaryCurrency,
          openingBalance: 0,
          creditLimit: Math.max(0, Number(payload.creditLimit) || 15000),
          color: '#8B5CF6',
          isArchived: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Seed default expense & income categories
      for (const cat of [...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES]) {
        batch.set(doc(db, 'users', userId, 'categories', cat.id), {
          id: cat.id,
          userId,
          name: cat.name,
          type: cat.type,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Optional initial overall monthly budget
      if (payload.monthlyBudget > 0) {
        batch.set(doc(db, 'users', userId, 'budgets', 'budget_monthly_overall'), {
          id: 'budget_monthly_overall',
          userId,
          scope: 'monthly_overall',
          period: 'monthly',
          amount: Number(payload.monthlyBudget),
          currency: payload.primaryCurrency,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        showToast('Welcome to KHARCHA! Your account is ready.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
      }
    },
    [user, showToast],
  );

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      if (!uid) return;
      const path = `users/${uid}/settings/preferences`;
      try {
        await updateDoc(doc(db, 'users', uid, 'settings', 'preferences'), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        showToast('Preferences saved.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid, showToast],
  );

  const refreshLiveExchangeRates = useCallback(async () => {
    if (!uid) return;
    try {
      const live = await fetchLiveExchangeRatesToAED();
      await updateDoc(doc(db, 'users', uid, 'settings', 'preferences'), {
        exchangeRates: live,
        updatedAt: serverTimestamp(),
      });
      showToast('Live exchange rates updated.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch live rates.';
      showToast(msg, 'error');
    }
  }, [uid, showToast]);

  const saveTransaction = useCallback(
    async (input: TransactionInput, existingId?: string) => {
      if (!uid) return;
      const txId = existingId || generateSafeId('tx');
      const path = `users/${uid}/transactions/${txId}`;
      const amount = Number(input.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Amount must be greater than zero.');
      }

      const snap = computeTransactionSnapshot(
        amount,
        input.currency,
        effectivePrefs.primaryCurrency,
        effectivePrefs.exchangeRates,
        input.customRateToAED,
      );

      const dateMs = new Date(input.date).getTime();
      const safeTimestampMs = Number.isFinite(dateMs) && dateMs > 0 ? dateMs : Date.now();
      const cleanDesc = (input.description.trim() || input.categoryName || 'Transaction').slice(
        0,
        FIELD_LIMITS.TX_DESC_MAX,
      );
      const cleanMerchant = input.merchant?.trim().slice(0, FIELD_LIMITS.TX_MERCHANT_MAX);

      const payload: Record<string, unknown> = {
        id: txId,
        userId: uid,
        type: input.type,
        amount: Number(amount.toFixed(2)),
        currency: input.currency,
        ...snap,
        categoryId: input.categoryId,
        categoryName: input.categoryName.slice(0, 60),
        walletId: input.walletId,
        paymentMethod: input.paymentMethod,
        date: input.date.slice(0, 40),
        timestampMs: safeTimestampMs,
        description: cleanDesc,
        updatedAt: serverTimestamp(),
      };

      if (input.type === 'transfer' && input.toWalletId) {
        payload.toWalletId = input.toWalletId;
      }
      if (cleanMerchant) {
        payload.merchant = cleanMerchant;
      }

      try {
        if (existingId) {
          const updatePayload = { ...payload };
          delete updatePayload.id;
          delete updatePayload.userId;
          await updateDoc(doc(db, 'users', uid, 'transactions', txId), updatePayload);
          showToast('Transaction updated.');
        } else {
          payload.createdAt = serverTimestamp();
          await setDoc(doc(db, 'users', uid, 'transactions', txId), payload);
          showToast('Transaction saved.');
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid, effectivePrefs, showToast],
  );

  const deleteTransaction = useCallback(
    async (txId: string) => {
      if (!uid) return;
      const path = `users/${uid}/transactions/${txId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'transactions', txId));
        showToast('Transaction deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, showToast],
  );

  const saveWallet = useCallback(
    async (
      input: {
        name: string;
        type: WalletType;
        currency: CurrencyCode;
        openingBalance: number;
        creditLimit?: number;
        color: string;
        isArchived?: boolean;
      },
      existingId?: string,
    ) => {
      if (!uid) return;
      const walletId = existingId || generateSafeId('wal');
      const path = `users/${uid}/wallets/${walletId}`;
      const base: Record<string, unknown> = {
        name: input.name.trim().slice(0, FIELD_LIMITS.WALLET_NAME_MAX),
        type: input.type,
        currency: input.currency,
        openingBalance: Number(input.openingBalance) || 0,
        color: input.color.slice(0, 24),
        isArchived: Boolean(input.isArchived),
        updatedAt: serverTimestamp(),
      };
      if (input.type === 'credit' && typeof input.creditLimit === 'number') {
        base.creditLimit = Math.max(0, input.creditLimit);
      }

      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'wallets', walletId), base);
          showToast('Wallet updated.');
        } else {
          await setDoc(doc(db, 'users', uid, 'wallets', walletId), {
            ...base,
            id: walletId,
            userId: uid,
            createdAt: serverTimestamp(),
          });
          showToast('Wallet created.');
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid, showToast],
  );

  const deleteWallet = useCallback(
    async (walletId: string) => {
      if (!uid) return;
      const path = `users/${uid}/wallets/${walletId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'wallets', walletId));
        showToast('Wallet removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, showToast],
  );

  const saveCategory = useCallback(
    async (
      input: { name: string; type: 'expense' | 'income'; icon: string; color: string },
      existingId?: string,
    ) => {
      if (!uid) return;
      const catId = existingId || generateSafeId('cat');
      const path = `users/${uid}/categories/${catId}`;
      const base = {
        name: input.name.trim().slice(0, FIELD_LIMITS.CATEGORY_NAME_MAX),
        type: input.type,
        icon: input.icon.slice(0, 40),
        color: input.color.slice(0, 24),
        updatedAt: serverTimestamp(),
      };
      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'categories', catId), base);
          showToast('Category updated.');
        } else {
          await setDoc(doc(db, 'users', uid, 'categories', catId), {
            ...base,
            id: catId,
            userId: uid,
            isDefault: false,
            createdAt: serverTimestamp(),
          });
          showToast('Category created.');
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid, showToast],
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      if (!uid) return;
      const path = `users/${uid}/categories/${categoryId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
        showToast('Category deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, showToast],
  );

  const saveBudget = useCallback(
    async (
      input: {
        scope: Budget['scope'];
        categoryId?: string;
        categoryName?: string;
        period: Budget['period'];
        amount: number;
        currency: CurrencyCode;
      },
      existingId?: string,
    ) => {
      if (!uid) return;
      const budgetId = existingId || generateSafeId('bdg');
      const path = `users/${uid}/budgets/${budgetId}`;
      const base: Record<string, unknown> = {
        scope: input.scope,
        period: input.period,
        amount: Math.max(1, Number(input.amount)),
        currency: input.currency,
        updatedAt: serverTimestamp(),
      };
      if (input.scope === 'category' && input.categoryId) {
        base.categoryId = input.categoryId;
        base.categoryName = (input.categoryName || 'Category').slice(0, 60);
      }

      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'budgets', budgetId), base);
          showToast('Budget updated.');
        } else {
          await setDoc(doc(db, 'users', uid, 'budgets', budgetId), {
            ...base,
            id: budgetId,
            userId: uid,
            createdAt: serverTimestamp(),
          });
          showToast('Budget created.');
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid, showToast],
  );

  const deleteBudget = useCallback(
    async (budgetId: string) => {
      if (!uid) return;
      const path = `users/${uid}/budgets/${budgetId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'budgets', budgetId));
        showToast('Budget removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, showToast],
  );

  const saveRecurring = useCallback(
    async (
      input: {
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
        merchant?: string;
        notes?: string;
        isActive: boolean;
      },
      existingId?: string,
    ) => {
      if (!uid) return;
      const recId = existingId || generateSafeId('rec');
      const path = `users/${uid}/recurringTransactions/${recId}`;
      const base: Record<string, unknown> = {
        title: input.title.trim().slice(0, FIELD_LIMITS.REC_TITLE_MAX),
        type: input.type,
        amount: Math.max(0.01, Number(input.amount)),
        currency: input.currency,
        categoryId: input.categoryId,
        categoryName: input.categoryName.slice(0, 60),
        walletId: input.walletId,
        paymentMethod: input.paymentMethod,
        frequency: input.frequency,
        startDate: input.startDate.slice(0, 20),
        nextDueDate: input.startDate.slice(0, 20),
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      };
      if (input.merchant?.trim()) {
        base.merchant = input.merchant.trim().slice(0, FIELD_LIMITS.TX_MERCHANT_MAX);
      }
      if (input.notes?.trim()) {
        base.notes = input.notes.trim().slice(0, FIELD_LIMITS.TX_DESC_MAX);
      }

      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'recurringTransactions', recId), base);
          showToast('Recurring rule updated.');
        } else {
          await setDoc(doc(db, 'users', uid, 'recurringTransactions', recId), {
            ...base,
            id: recId,
            userId: uid,
            createdAt: serverTimestamp(),
          });
          showToast('Recurring schedule added.');
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid, showToast],
  );

  const deleteRecurring = useCallback(
    async (recId: string) => {
      if (!uid) return;
      const path = `users/${uid}/recurringTransactions/${recId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'recurringTransactions', recId));
        showToast('Recurring schedule deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, showToast],
  );

  const processRecurringNow = useCallback(
    async (rec: RecurringTransaction) => {
      if (!uid) return;
      const dueDate = rec.nextDueDate;
      const deterministicTxId = `rec_${rec.id}_${dueDate.replace(/[^0-9]/g, '')}`;
      if (
        rec.lastGeneratedDate === dueDate ||
        transactions.some(
          (t) =>
            t.id === deterministicTxId ||
            (t.recurringId === rec.id && t.recurringOccurrenceDate === dueDate),
        )
      ) {
        showToast('This occurrence has already been recorded.', 'info');
        return;
      }

      const snap = computeTransactionSnapshot(
        rec.amount,
        rec.currency,
        effectivePrefs.primaryCurrency,
        effectivePrefs.exchangeRates,
      );
      const isoDate = `${dueDate}T09:00`;
      const batch = writeBatch(db);
      const txPayload: Record<string, unknown> = {
        id: deterministicTxId,
        userId: uid,
        type: rec.type,
        amount: Number(rec.amount.toFixed(2)),
        currency: rec.currency,
        ...snap,
        categoryId: rec.categoryId,
        categoryName: rec.categoryName.slice(0, 60),
        walletId: rec.walletId,
        paymentMethod: rec.paymentMethod,
        date: isoDate,
        timestampMs: new Date(isoDate).getTime() || Date.now(),
        description: rec.title.slice(0, FIELD_LIMITS.TX_DESC_MAX),
        recurringId: rec.id,
        recurringOccurrenceDate: dueDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (rec.merchant) {
        txPayload.merchant = rec.merchant.slice(0, FIELD_LIMITS.TX_MERCHANT_MAX);
      }

      batch.set(doc(db, 'users', uid, 'transactions', deterministicTxId), txPayload);
      batch.update(doc(db, 'users', uid, 'recurringTransactions', rec.id), {
        nextDueDate: advanceRecurringDate(dueDate, rec.frequency),
        lastGeneratedDate: dueDate,
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        showToast(`Recorded "${rec.title}" and advanced next due date.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/recurringTransactions/${rec.id}`);
      }
    },
    [uid, transactions, effectivePrefs, showToast],
  );

  const saveSavingsGoal = useCallback(
    async (
      input: {
        name: string;
        targetAmount: number;
        currentAmount: number;
        currency: CurrencyCode;
        targetDate: string;
        category: string;
        color: string;
      },
      existingId?: string,
    ) => {
      if (!uid) return;
      const goalId = existingId || generateSafeId('goal');
      const path = `users/${uid}/savingsGoals/${goalId}`;
      const base = {
        name: input.name.trim().slice(0, FIELD_LIMITS.GOAL_NAME_MAX),
        targetAmount: Math.max(1, Number(input.targetAmount)),
        currentAmount: Math.max(0, Number(input.currentAmount)),
        currency: input.currency,
        targetDate: input.targetDate.slice(0, 20),
        category: input.category.trim().slice(0, 40),
        color: input.color.slice(0, 24),
        updatedAt: serverTimestamp(),
      };

      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'savingsGoals', goalId), base);
          showToast('Savings goal updated.');
        } else {
          await setDoc(doc(db, 'users', uid, 'savingsGoals', goalId), {
            ...base,
            id: goalId,
            userId: uid,
            createdAt: serverTimestamp(),
          });
          showToast('Savings goal created.');
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid, showToast],
  );

  const contributeToGoal = useCallback(
    async (goal: SavingsGoal, addedAmount: number) => {
      if (!uid || addedAmount <= 0) return;
      const path = `users/${uid}/savingsGoals/${goal.id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'savingsGoals', goal.id), {
          currentAmount: Number((goal.currentAmount + addedAmount).toFixed(2)),
          updatedAt: serverTimestamp(),
        });
        showToast(`Added contribution to "${goal.name}".`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid, showToast],
  );

  const deleteSavingsGoal = useCallback(
    async (goalId: string) => {
      if (!uid) return;
      const path = `users/${uid}/savingsGoals/${goalId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'savingsGoals', goalId));
        showToast('Savings goal deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, showToast],
  );

  const saveCard = useCallback(
    async (
      input: {
        nickname?: string;
        cardholderName: string;
        cardType: CardType;
        network: CardNetwork;
        lastFourDigits: string;
        expiryMonth: number;
        expiryYear: number;
        accentTheme?: CardAccentTheme;
        isDefault?: boolean;
      },
      existingId?: string,
    ) => {
      if (!uid) return;
      const cardId = existingId || generateSafeId('card');
      const path = `users/${uid}/cards/${cardId}`;

      const cleanLast4 = input.lastFourDigits.replace(/\D/g, '').slice(-4);
      if (!FIELD_LIMITS.CARD_LAST4_PATTERN.test(cleanLast4)) {
        throw new Error('Last 4 digits must be exactly 4 numeric digits.');
      }

      const cleanHolder = input.cardholderName.trim().slice(0, FIELD_LIMITS.CARD_HOLDER_MAX);
      if (!cleanHolder) {
        throw new Error('Cardholder name is required.');
      }

      const cleanNick = input.nickname?.trim().slice(0, FIELD_LIMITS.CARD_NICKNAME_MAX);
      const month = Math.max(1, Math.min(12, Math.trunc(Number(input.expiryMonth) || 1)));
      const year = Math.max(2024, Math.min(2060, Math.trunc(Number(input.expiryYear) || 2026)));
      const shouldBeDefault =
        Boolean(input.isDefault) || (!existingId && cards.length === 0);

      const batch = writeBatch(db);

      if (shouldBeDefault) {
        for (const existingCard of cards) {
          if (existingCard.id !== cardId && existingCard.isDefault) {
            batch.update(doc(db, 'users', uid, 'cards', existingCard.id), {
              isDefault: false,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }

      const base: Record<string, unknown> = {
        cardholderName: cleanHolder,
        cardType: input.cardType,
        network: input.network,
        lastFourDigits: cleanLast4,
        expiryMonth: month,
        expiryYear: year,
        accentTheme: input.accentTheme || 'emerald',
        isDefault: shouldBeDefault,
        updatedAt: serverTimestamp(),
      };

      if (cleanNick) {
        base.nickname = cleanNick;
      } else if (existingId) {
        base.nickname = '';
      }

      if (existingId) {
        batch.update(doc(db, 'users', uid, 'cards', cardId), base);
      } else {
        batch.set(doc(db, 'users', uid, 'cards', cardId), {
          ...base,
          id: cardId,
          userId: uid,
          createdAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        showToast(existingId ? 'Card updated.' : 'Card added to your wallet.');
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid, cards, showToast],
  );

  const setDefaultCard = useCallback(
    async (cardId: string) => {
      if (!uid) return;
      const target = cards.find((c) => c.id === cardId);
      if (!target || target.isDefault) return;
      const path = `users/${uid}/cards/${cardId}`;

      const batch = writeBatch(db);
      for (const c of cards) {
        if (c.id === cardId) {
          batch.update(doc(db, 'users', uid, 'cards', c.id), {
            isDefault: true,
            updatedAt: serverTimestamp(),
          });
        } else if (c.isDefault) {
          batch.update(doc(db, 'users', uid, 'cards', c.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }

      try {
        await batch.commit();
        showToast(`${target.nickname || target.cardholderName} set as default card.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid, cards, showToast],
  );

  const deleteCard = useCallback(
    async (cardId: string) => {
      if (!uid) return;
      const target = cards.find((c) => c.id === cardId);
      const path = `users/${uid}/cards/${cardId}`;
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'cards', cardId));

      if (target?.isDefault) {
        const nextCard = cards.find((c) => c.id !== cardId);
        if (nextCard) {
          batch.update(doc(db, 'users', uid, 'cards', nextCard.id), {
            isDefault: true,
            updatedAt: serverTimestamp(),
          });
        }
      }

      try {
        await batch.commit();
        showToast('Card removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, cards, showToast],
  );

  const saveSubscription = useCallback(
    async (
      input: {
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
      },
      existingId?: string,
    ) => {
      if (!uid) return;
      const subscriptionId = existingId || generateSafeId('sub');
      const path = `users/${uid}/subscriptions/${subscriptionId}`;

      const cleanName = input.name.trim().slice(0, FIELD_LIMITS.SUB_NAME_MAX);
      const cleanProvider = input.provider.trim().slice(0, FIELD_LIMITS.SUB_PROVIDER_MAX) || cleanName;
      const safeAmount = Number(input.amount);
      if (!cleanName || !Number.isFinite(safeAmount) || safeAmount <= 0) {
        throw new Error('Subscription name and positive amount are required.');
      }

      const normalizedInterval =
        input.billingFrequency === 'custom'
          ? {
              count: Math.max(1, Math.min(365, Math.trunc(Number(input.billingInterval?.count) || 1))),
              unit: input.billingInterval?.unit || 'months',
            }
          : getDefaultIntervalForFrequency(input.billingFrequency);

      const cleanUrl = normalizeOptionalHttpUrl(input.websiteUrl);
      const cleanNotes = input.notes?.trim().slice(0, FIELD_LIMITS.SUB_NOTES_MAX);
      const cleanPaymentNick = input.paymentNickname
        ?.trim()
        .slice(0, FIELD_LIMITS.SUB_PAYMENT_NICK_MAX);
      const cleanCardId = input.cardId?.trim().slice(0, FIELD_LIMITS.ID_MAX);
      const cleanCancelNotes = input.cancellationNotes
        ?.trim()
        .slice(0, FIELD_LIMITS.SUB_CANCEL_NOTES_MAX);

      const base: Record<string, unknown> = {
        name: cleanName,
        provider: cleanProvider,
        category: input.category,
        amount: Number(safeAmount.toFixed(2)),
        currency: input.currency,
        billingFrequency: input.billingFrequency,
        billingInterval: normalizedInterval,
        nextBillingDate: (input.nextBillingDate || toLocalDateInput(new Date())).slice(0, 20),
        paymentMethod: input.paymentMethod,
        walletId: input.walletId,
        reminderSettings: {
          sevenDaysBefore: Boolean(input.reminderSettings.sevenDaysBefore),
          threeDaysBefore: Boolean(input.reminderSettings.threeDaysBefore),
          oneDayBefore: Boolean(input.reminderSettings.oneDayBefore),
          onBillingDate: Boolean(input.reminderSettings.onBillingDate),
          browserNotifications: Boolean(input.reminderSettings.browserNotifications),
        },
        status: input.status,
        updatedAt: serverTimestamp(),
      };

      if (cleanCardId) base.cardId = cleanCardId;
      else if (existingId) base.cardId = '';

      if (cleanPaymentNick) base.paymentNickname = cleanPaymentNick;
      else if (existingId) base.paymentNickname = '';

      if (cleanUrl) base.websiteUrl = cleanUrl;
      else if (existingId) base.websiteUrl = '';

      if (cleanNotes) base.notes = cleanNotes;
      else if (existingId) base.notes = '';

      if (input.status === 'cancelled') {
        base.cancellationDate = (input.cancellationDate || toLocalDateInput(new Date())).slice(0, 20);
        if (input.expiryDate?.trim()) {
          base.expiryDate = input.expiryDate.trim().slice(0, 20);
        } else if (existingId) {
          base.expiryDate = '';
        }
        if (cleanCancelNotes) {
          base.cancellationNotes = cleanCancelNotes;
        } else if (existingId) {
          base.cancellationNotes = '';
        }
      } else if (existingId) {
        base.cancellationDate = '';
        base.expiryDate = '';
        base.cancellationNotes = '';
      }

      try {
        if (existingId) {
          await updateDoc(doc(db, 'users', uid, 'subscriptions', subscriptionId), base);
          showToast('Subscription updated.');
        } else {
          await setDoc(doc(db, 'users', uid, 'subscriptions', subscriptionId), {
            ...base,
            id: subscriptionId,
            userId: uid,
            createdAt: serverTimestamp(),
          });
          showToast('Subscription added.');
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid, showToast],
  );

  const updateSubscriptionStatus = useCallback(
    async (
      subscriptionId: string,
      status: SubscriptionStatus,
      cancelDetails?: {
        cancellationDate?: string;
        expiryDate?: string;
        cancellationNotes?: string;
      },
    ) => {
      if (!uid) return;
      const path = `users/${uid}/subscriptions/${subscriptionId}`;
      const patch: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
      };

      if (status === 'cancelled') {
        patch.cancellationDate = (
          cancelDetails?.cancellationDate || toLocalDateInput(new Date())
        ).slice(0, 20);
        patch.expiryDate = (cancelDetails?.expiryDate || '').trim().slice(0, 20);
        patch.cancellationNotes = (cancelDetails?.cancellationNotes || '')
          .trim()
          .slice(0, FIELD_LIMITS.SUB_CANCEL_NOTES_MAX);
      }

      try {
        await updateDoc(doc(db, 'users', uid, 'subscriptions', subscriptionId), patch);
        showToast(
          status === 'active'
            ? 'Subscription resumed.'
            : status === 'paused'
              ? 'Subscription paused.'
              : 'Subscription marked as cancelled.',
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid, showToast],
  );

  const deleteSubscription = useCallback(
    async (subscriptionId: string) => {
      if (!uid) return;
      const path = `users/${uid}/subscriptions/${subscriptionId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'subscriptions', subscriptionId));
        showToast('Subscription removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, showToast],
  );

  const markSubscriptionPaid = useCallback(
    async (input: {
      subscription: Subscription;
      paidDate: string;
      amount: number;
      currency: CurrencyCode;
      walletId: string;
      paymentMethod: PaymentMethod;
      paymentNickname?: string;
      notes?: string;
      billingPeriod: string;
      advanceNextBillingDate?: boolean;
    }): Promise<boolean> => {
      if (!uid) return false;
      const sub = input.subscription;
      const billingPeriod = (input.billingPeriod || sub.nextBillingDate).slice(0, 20);
      const paymentId = buildSubscriptionPaymentId(sub.id, billingPeriod);
      const txId = buildSubscriptionTxId(sub.id, billingPeriod);

      const duplicateExists =
        subscriptionPayments.some(
          (p) =>
            p.id === paymentId ||
            (p.subscriptionId === sub.id && p.billingPeriod === billingPeriod),
        ) ||
        transactions.some(
          (t) =>
            t.id === txId ||
            (t.subscriptionId === sub.id && t.subscriptionBillingPeriod === billingPeriod),
        );

      if (duplicateExists) {
        showToast('A payment is already recorded for this billing cycle.', 'info');
        return false;
      }

      const safeAmount = Number(input.amount);
      if (!Number.isFinite(safeAmount) || safeAmount <= 0) {
        throw new Error('Payment amount must be greater than zero.');
      }

      const snap = computeTransactionSnapshot(
        safeAmount,
        input.currency,
        effectivePrefs.primaryCurrency,
        effectivePrefs.exchangeRates,
      );

      const { categoryId, categoryName } = resolveLinkedExpenseCategory(sub.category, categories);
      const cleanPaidDate = (input.paidDate || toLocalDateInput(new Date())).slice(0, 20);
      const txIsoDate = `${cleanPaidDate}T09:00`;
      const paidAtMs = new Date(txIsoDate).getTime() || Date.now();
      const cleanNotes = input.notes?.trim().slice(0, FIELD_LIMITS.TX_DESC_MAX);
      const cleanNick = (input.paymentNickname ?? sub.paymentNickname)
        ?.trim()
        .slice(0, FIELD_LIMITS.SUB_PAYMENT_NICK_MAX);

      const txPayload: Record<string, unknown> = {
        id: txId,
        userId: uid,
        type: 'expense',
        amount: Number(safeAmount.toFixed(2)),
        currency: input.currency,
        ...snap,
        categoryId,
        categoryName: categoryName.slice(0, 60),
        walletId: input.walletId,
        paymentMethod: input.paymentMethod,
        date: txIsoDate,
        timestampMs: paidAtMs,
        description: (cleanNotes
          ? `${sub.name} — ${cleanNotes}`
          : `${sub.name} subscription`
        ).slice(0, FIELD_LIMITS.TX_DESC_MAX),
        merchant: sub.provider.slice(0, FIELD_LIMITS.TX_MERCHANT_MAX),
        subscriptionId: sub.id,
        subscriptionBillingPeriod: billingPeriod,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const paymentPayload: Record<string, unknown> = {
        id: paymentId,
        userId: uid,
        subscriptionId: sub.id,
        subscriptionName: sub.name.slice(0, FIELD_LIMITS.SUB_NAME_MAX),
        provider: sub.provider.slice(0, FIELD_LIMITS.SUB_PROVIDER_MAX),
        billingPeriod,
        paidDate: cleanPaidDate,
        paidAtMs,
        amount: Number(safeAmount.toFixed(2)),
        currency: input.currency,
        ...snap,
        walletId: input.walletId,
        paymentMethod: input.paymentMethod,
        transactionId: txId,
        status: 'paid',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (cleanNick) {
        paymentPayload.paymentNickname = cleanNick;
      }
      if (cleanNotes) {
        paymentPayload.notes = cleanNotes;
      }

      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'transactions', txId), txPayload);
      batch.set(doc(db, 'users', uid, 'subscriptionPayments', paymentId), paymentPayload);

      if (input.advanceNextBillingDate !== false) {
        const nextDate = advanceSubscriptionDate(
          sub.nextBillingDate,
          sub.billingFrequency,
          sub.billingInterval,
        );
        batch.update(doc(db, 'users', uid, 'subscriptions', sub.id), {
          nextBillingDate: nextDate,
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        showToast(`Recorded ${sub.name} payment & synced expense.`);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/subscriptionPayments/${paymentId}`);
        return false;
      }
    },
    [uid, subscriptionPayments, transactions, effectivePrefs, categories, showToast],
  );

  const needsOnboarding = Boolean(
    user && prefsLoaded && (!preferences || !preferences.onboardingCompleted),
  );

  const value: FinanceContextValue = {
    authReady,
    dataLoading,
    user,
    profile,
    preferences: effectivePrefs,
    needsOnboarding,
    wallets,
    categories,
    transactions,
    hasMoreTransactions: transactions.length >= txLimit,
    loadMoreTransactions: () => setTxLimit((prev) => prev + 500),
    budgets,
    budgetStatuses,
    recurringTransactions,
    savingsGoals,
    notifications,
    insights,
    toasts,
    showToast,
    dismissToast,
    signInWithGoogle,
    logout,
    completeOnboarding,
    updatePreferences,
    refreshLiveExchangeRates,
    saveTransaction,
    deleteTransaction,
    saveWallet,
    deleteWallet,
    saveCategory,
    deleteCategory,
    saveBudget,
    deleteBudget,
    saveRecurring,
    deleteRecurring,
    processRecurringNow,
    saveSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
    cards,
    saveCard,
    setDefaultCard,
    deleteCard,
    subscriptions,
    subscriptionPayments,
    saveSubscription,
    updateSubscriptionStatus,
    deleteSubscription,
    markSubscriptionPaid,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
