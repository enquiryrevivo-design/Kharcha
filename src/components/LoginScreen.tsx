import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import { KharchaMonogram } from './BrandMark';
import { triggerRipple } from './MotionPrimitives';

const EASE_SETTLE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const LoginScreen: React.FC = () => {
  const { signInWithGoogle } = useFinance();
  const reduced = useReducedMotion();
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
    <main className="relative min-h-[100dvh] w-full bg-[#0B0F12] text-slate-100 flex flex-col items-center pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] overflow-x-hidden">
      {/* Full-viewport emerald radial atmosphere & soft floating lights */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 45%, rgba(16, 185, 129, 0.09) 0%, rgba(11, 15, 18, 0) 70%)',
          }}
        />
        <div
          className="animate-ambient-a absolute -top-36 right-[-10%] w-[420px] h-[420px] rounded-full opacity-20 blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(16, 185, 129, 0.45) 0%, rgba(16, 185, 129, 0) 72%)',
          }}
        />
        <div
          className="animate-ambient-b absolute -bottom-40 left-[-10%] w-[440px] h-[440px] rounded-full opacity-15 blur-[120px]"
          style={{
            background:
              'radial-gradient(circle, rgba(20, 184, 166, 0.36) 0%, rgba(16, 185, 129, 0) 74%)',
          }}
        />
      </div>

      {/* Centered compact login card with gentle ambient glow behind it */}
      <div className="relative z-10 my-auto w-[calc(100%-32px)] max-w-[420px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-[36px] opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.22) 0%, rgba(16, 185, 129, 0) 72%)',
          }}
        />

        <motion.section
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, ease: EASE_SETTLE }}
          className="relative rounded-[24px] bg-gradient-to-b from-[#131c1a]/80 via-[#0e1418]/88 to-[#0b0f12]/95 backdrop-blur-xl border border-emerald-500/20 shadow-[inset_0_1px_0_rgba(52,211,153,0.14),0_24px_60px_-18px_rgba(0,0,0,0.8),0_0_48px_-18px_rgba(16,185,129,0.22)] px-5 py-7 sm:px-9 sm:py-9 text-center"
        >
          {/* Subtle top specular accent line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/45 to-transparent"
          />

          {/* Prominent KHARCHA Monogram & Wordmark */}
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.05, ease: EASE_SETTLE }}
            className="flex flex-col items-center gap-3"
          >
            <KharchaMonogram animated className="w-14 h-14 sm:w-16 sm:h-16" />
            <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold tracking-[0.08em] text-white leading-none whitespace-nowrap">
              KHARCHA
            </h1>
          </motion.div>

          {/* Tagline & Supporting Copy */}
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.12, ease: EASE_SETTLE }}
            className="mt-3.5 space-y-2"
          >
            <p className="font-display text-base sm:text-[18px] font-semibold text-emerald-400 tracking-tight leading-snug [text-wrap:balance]">
              Your Money. Your Control.
            </p>
            <p className="text-[13px] sm:text-sm text-slate-400 leading-relaxed max-w-[280px] sm:max-w-[300px] mx-auto [text-wrap:balance]">
              Manage your money. Track your spending. Reach your goals.
            </p>
          </motion.div>

          {/* Authentication Error Feedback */}
          {errorMsg && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 text-left"
            >
              {errorMsg}
            </div>
          )}

          {/* Primary Google Sign-In CTA */}
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.18, ease: EASE_SETTLE }}
            className="mt-7"
          >
            <button
              type="button"
              onClick={(e) => void handleLogin(e)}
              disabled={signingIn}
              className="ripple-surface w-full min-h-[48px] flex items-center justify-center gap-3 rounded-[14px] bg-white px-4 sm:px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 hover:shadow-[0_12px_28px_-8px_rgba(16,185,129,0.42)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F12] transition-all duration-150 disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)] whitespace-nowrap"
            >
              {signingIn ? (
                <Loader2 className="w-5 h-5 animate-spin text-slate-700 shrink-0" />
              ) : (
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
              )}
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            </button>
          </motion.div>
        </motion.section>
      </div>
    </main>
  );
};
