import React, { useState } from 'react';
import {
  ArrowRightLeft,
  BarChart3,
  Lock,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import { AmbientBackdrop, triggerRipple } from './MotionPrimitives';

export const LoginScreen: React.FC = () => {
  const { signInWithGoogle } = useFinance();
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerRipple(e);
    if (signingIn) return;
    setSigningIn(true);
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B0E] text-slate-100 flex flex-col justify-between relative overflow-hidden">
      <AmbientBackdrop />

      {/* Top Bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <BrandMark size="md" />
        <PWAInstallButton />
      </header>

      {/* Main Split Content */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 space-y-6"
        >
          <p className="text-xs font-semibold tracking-wider text-emerald-400">
            Personal Finance & Multi-Currency Ledger
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1] max-w-xl [text-wrap:balance]">
            Your Money. Your Control.
          </h1>
          <p className="text-base sm:text-lg text-slate-400 max-w-xl leading-relaxed">
            Built for everyday life across the UAE and India. Track AED and INR spending side by
            side, reconcile cash, bank, and credit cards accurately, and keep every dirham
            accounted for in your private vault.
          </p>

          <div className="grid sm:grid-cols-3 gap-5 pt-4 border-t border-white/[0.08]">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                <ArrowRightLeft className="w-4 h-4" />
                <span>AED & INR Native</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Freezes historical exchange rates at transaction time so past reports stay exact.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                <Wallet className="w-4 h-4" />
                <span>True Reconciliation</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Separates transfers and card repayments from expenses to prevent double counting.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                <BarChart3 className="w-4 h-4" />
                <span>Budgets & Analytics</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                80% and 100% budget alerts, recurring schedules, and instant Excel or PDF exports.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Frosted Glass Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5"
        >
          <div className="rounded-3xl glass-card-hero p-7 sm:p-9">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-semibold text-white">
                Sign in to KHARCHA
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                Access your private, encrypted financial workspace across desktop and mobile.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={(e) => void handleLogin(e)}
              disabled={signingIn}
              className="ripple-surface w-full min-h-[48px] flex items-center justify-center gap-3 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-slate-100 active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer shadow-lg shadow-emerald-500/10"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{signingIn ? 'Connecting with Google...' : 'Continue with Google'}</span>
            </button>

            <div className="mt-6 pt-5 border-t border-white/[0.08] space-y-2.5 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Strictly isolated per-user Firestore rules keyed to your UID.</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Never stores card numbers, CVVs, or banking passwords.</span>
              </div>
            </div>
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
        <span>KHARCHA Personal Finance</span>
        <span>Private Cloud Sync · Offline Ready</span>
      </footer>
    </div>
  );
};
