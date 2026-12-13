import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarClock,
  CreditCard,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Moon,
  PieChart,
  PiggyBank,
  Plus,
  Repeat,
  Settings,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { NavSection, Transaction, TransactionType } from './types/finance';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandMark, KharchaMonogram, ToastStack } from './components/BrandMark';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallButton';
import { LoginScreen } from './components/LoginScreen';
import { OnboardingWizard } from './components/OnboardingWizard';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { WalletsView } from './components/WalletsView';
import { CardsView } from './components/CardsView';
import { SubscriptionsView } from './components/SubscriptionsView';
import { BudgetsView } from './components/BudgetsView';
import { RecurringView } from './components/RecurringView';
import { GoalsView } from './components/GoalsView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import {
  AmbientBackdrop,
  InitialAppLoader,
  PageTransition,
  triggerRipple,
} from './components/MotionPrimitives';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ListOrdered },
  { id: 'wallets', label: 'Wallets', icon: Wallet },
  { id: 'cards', label: 'My Cards', icon: CreditCard },
  { id: 'subscriptions', label: 'Subscriptions', icon: CalendarClock },
  { id: 'budgets', label: 'Budgets', icon: PieChart },
  { id: 'recurring', label: 'Recurring', icon: Repeat },
  { id: 'goals', label: 'Goals', icon: PiggyBank },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const AppShell: React.FC = () => {
  const {
    authReady,
    user,
    needsOnboarding,
    preferences,
    notifications,
    toasts,
    dismissToast,
    updatePreferences,
    logout,
  } = useFinance();

  const [activeView, setActiveView] = useState<NavSection>('dashboard');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [defaultTxType, setDefaultTxType] = useState<TransactionType>('expense');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);

  const openAddTx = (type: TransactionType = 'expense', e?: React.MouseEvent<HTMLElement>) => {
    if (e) triggerRipple(e);
    setEditingTx(null);
    setDefaultTxType(type);
    setTxModalOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setDefaultTxType(tx.type);
    setTxModalOpen(true);
  };

  if (!authReady) {
    return <InitialAppLoader />;
  }

  if (!user) {
    return (
      <>
        <LoginScreen />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
        <OfflineBanner />
      </>
    );
  }

  if (needsOnboarding) {
    return (
      <>
        <OnboardingWizard />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
        <OfflineBanner />
      </>
    );
  }

  const theme = preferences?.theme ?? 'dark';

  const toggleTheme = () => {
    void updatePreferences({ theme: theme === 'dark' ? 'light' : 'dark' });
  };

  const navigate = (view: NavSection) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    setNotifPanelOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 dark:bg-[#090B0E] dark:text-slate-100 flex relative">
      <AmbientBackdrop />

      {/* Desktop Glass Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 glass-panel border-r border-slate-200/80 dark:border-white/[0.08] p-4 justify-between z-30 rounded-none overflow-y-auto overscroll-contain">
        <div className="space-y-6">
          <div className="px-2 pt-1 flex items-center justify-between">
            <BrandMark />
          </div>

          <button
            type="button"
            onClick={(e) => openAddTx('expense', e)}
            className="ripple-surface btn-emerald-glow w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-950 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </button>

          <nav className="space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`relative w-full min-h-[42px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/25 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-emerald-500' : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Frosted Profile Card */}
        <div className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-white/[0.08]">
          <div className="flex items-center justify-between px-1">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark or light theme"
              className="p-2 rounded-xl glass-subtle text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-2xl glass-card">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-xl object-cover shrink-0 border border-emerald-500/20"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center font-bold text-sm shrink-0">
                {(user.displayName || 'K')[0]}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {user.displayName || 'Account'}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 relative z-10">
        {/* Mobile Top Glass Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 glass-panel border-b border-slate-200/70 dark:border-white/[0.08] flex items-center justify-between rounded-none">
          <BrandMark size="sm" />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setNotifPanelOpen((v) => !v)}
              aria-label="Notifications"
              className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 active:scale-95 transition-transform cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {notifications.length > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-500" />
              )}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 active:scale-95 transition-transform cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Desktop Glass Header Bar */}
        <div className="hidden lg:flex items-center justify-between px-8 py-4 border-b border-slate-200/70 dark:border-white/[0.06] glass-panel sticky top-0 z-20 rounded-none">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <KharchaMonogram className="w-4 h-4" />
            <span className="font-display font-bold tracking-[0.06em] text-slate-700 dark:text-slate-200">
              KHARCHA
            </span>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 dark:text-white font-semibold">
              {NAV_ITEMS.find((i) => i.id === activeView)?.label ?? activeView}
            </span>
          </div>

          <div className="flex items-center gap-3 relative">
            <button
              type="button"
              onClick={() => setNotifPanelOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl glass-subtle px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-emerald-500" />
              <span>Alerts ({notifications.length})</span>
            </button>
          </div>
        </div>

        {/* Animated Glass Notifications Dropdown */}
        <AnimatePresence>
          {notifPanelOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-16 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl glass-panel p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Financial Alerts
                </h3>
                <button
                  type="button"
                  onClick={() => setNotifPanelOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">
                  All budgets and recurring schedules are healthy.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto overscroll-contain pr-1">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => n.actionView && navigate(n.actionView)}
                      className="w-full text-left rounded-xl glass-subtle p-3 hover:border-emerald-500/40 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {n.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{n.message}</div>
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active View Viewport with smooth PageTransition */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-10">
          <PageTransition viewKey={activeView}>
            {activeView === 'dashboard' && (
              <DashboardView
                onAddTransaction={() => openAddTx('expense')}
                onEditTransaction={openEditTx}
                onNavigate={navigate}
              />
            )}
            {activeView === 'transactions' && (
              <TransactionsView
                onAddTransaction={() => openAddTx('expense')}
                onEditTransaction={openEditTx}
              />
            )}
            {activeView === 'wallets' && (
              <WalletsView onOpenTransfer={() => openAddTx('transfer')} />
            )}
            {activeView === 'cards' && <CardsView />}
            {activeView === 'subscriptions' && (
              <SubscriptionsView onEditTransaction={openEditTx} />
            )}
            {activeView === 'budgets' && <BudgetsView />}
            {activeView === 'recurring' && <RecurringView />}
            {activeView === 'goals' && <GoalsView />}
            {activeView === 'analytics' && <AnalyticsView />}
            {activeView === 'settings' && <SettingsView />}
          </PageTransition>
        </main>
      </div>

      {/* Desktop Glowing Floating Action Button */}
      <button
        type="button"
        onClick={(e) => openAddTx('expense', e)}
        aria-label="Quick add transaction"
        className="ripple-surface btn-emerald-glow hidden lg:flex fixed bottom-6 right-6 z-40 w-14 h-14 rounded-2xl text-slate-950 items-center justify-center cursor-pointer"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Mobile Translucent Floating Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-3 left-3 right-3 z-40 rounded-2xl glass-panel pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors active:scale-95 cursor-pointer ${
              activeView === 'dashboard'
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('transactions')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors active:scale-95 cursor-pointer ${
              activeView === 'transactions'
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ListOrdered className="w-5 h-5" />
            <span>Ledger</span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={(e) => openAddTx('expense', e)}
              aria-label="Add transaction"
              className="ripple-surface btn-emerald-glow -mt-5 w-12 h-12 rounded-2xl text-slate-950 flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('wallets')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors active:scale-95 cursor-pointer ${
              activeView === 'wallets'
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span>Wallets</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors active:scale-95 cursor-pointer ${
              [
                'cards',
                'subscriptions',
                'budgets',
                'recurring',
                'goals',
                'analytics',
                'settings',
              ].includes(activeView)
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Glass More Menu Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="w-full rounded-t-3xl glass-panel p-6 pb-8 space-y-4"
            >
              <div className="w-10 h-1 bg-slate-300 dark:bg-white/20 rounded-full mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Explore KHARCHA
                </h3>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-slate-400 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {NAV_ITEMS.filter((i) => !['dashboard', 'transactions', 'wallets'].includes(i.id)).map(
                  (item) => {
                    const Icon = item.icon;
                    const active = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(item.id)}
                        className={`min-h-[52px] flex items-center gap-3 px-4 rounded-2xl border text-sm font-medium active:scale-[0.98] transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            : 'glass-subtle text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  },
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transaction Create / Edit Modal */}
      <TransactionModal
        open={txModalOpen}
        editingTx={editingTx}
        defaultType={defaultTxType}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      <OfflineBanner />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <FinanceProvider>
        <AppShell />
      </FinanceProvider>
    </ErrorBoundary>
  );
}
