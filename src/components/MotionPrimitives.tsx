import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useReducedMotion } from 'motion/react';
import { CurrencyCode } from '../types/finance';
import { formatMoney } from '../lib/currency';

const EASE_SETTLE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Subtle layered ambient emerald lighting & floating orbs.
 * GPU-only transforms; automatically quiet under prefers-reduced-motion.
 */
export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {/* Top-right emerald radial glow */}
      <div
        className="animate-ambient-a absolute -top-40 -right-32 w-[480px] h-[480px] rounded-full opacity-25 dark:opacity-25 blur-[110px]"
        style={{
          background:
            'radial-gradient(circle, rgba(16,185,129,0.42) 0%, rgba(16,185,129,0.08) 55%, transparent 75%)',
        }}
      />
      {/* Bottom-left deep teal/emerald orb */}
      <div
        className="animate-ambient-b absolute -bottom-48 -left-36 w-[520px] h-[520px] rounded-full opacity-20 dark:opacity-20 blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, rgba(20,184,166,0.34) 0%, rgba(16,185,129,0.06) 55%, transparent 78%)',
        }}
      />
      {/* Soft center-top ambient wash */}
      <div
        className="hidden dark:block absolute top-0 inset-x-0 h-[360px]"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(16, 185, 129, 0.08) 0%, transparent 100%)',
        }}
      />
    </div>
  );
};

/**
 * Initial application boot screen with animated KHARCHA logo & emerald circular loader.
 */
export const InitialAppLoader: React.FC = () => {
  const reduced = useReducedMotion();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090B0E] relative flex flex-col items-center justify-center p-6 overflow-hidden">
      <AmbientBackdrop />
      <motion.div
        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: EASE_SETTLE }}
        className="relative z-10 flex flex-col items-center gap-5"
      >
        <div className="relative w-24 h-24 flex items-center justify-center">
          {/* Glowing emerald circular ring */}
          <div
            className="animate-loader-spin absolute inset-0 rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, transparent 210deg, rgba(16,185,129,0.95) 340deg, rgba(52,211,153,1) 360deg)',
              WebkitMask:
                'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
              mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
              filter: 'drop-shadow(0 0 12px rgba(16, 185, 129, 0.45))',
            }}
          />
          {/* Inner glass emblem */}
          <div className="w-[78px] h-[78px] rounded-2xl glass-card-hero flex items-center justify-center">
            <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none" aria-hidden="true">
              <motion.path
                d="M12 9V31"
                stroke="currentColor"
                className="text-slate-900 dark:text-slate-50"
                strokeWidth="3.5"
                strokeLinecap="round"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.55, ease: EASE_SETTLE }}
              />
              <motion.path
                d="M28 10L17 20L28 30"
                stroke="#10B981"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.65, delay: 0.12, ease: EASE_SETTLE }}
              />
              <circle cx="28" cy="10" r="2.3" fill="#34D399" />
            </svg>
          </div>
        </div>

        <div className="text-center space-y-1">
          <div className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            KHARCHA
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your Money. Your Control.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

/**
 * Smooth count-up animation for financial amounts. Always settles on exact real value.
 */
export const AnimatedMoney: React.FC<{
  value: number;
  currency: CurrencyCode;
  showSign?: boolean;
  compact?: boolean;
  className?: string;
}> = ({ value, currency, showSign = false, compact = false, className = '' }) => {
  const reduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(0);

  useEffect(() => {
    if (reduced) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const from = prevValueRef.current;
    const controls = animate(from, value, {
      duration: 0.55,
      ease: EASE_SETTLE,
      onUpdate: (latest) => setDisplayValue(latest),
      onComplete: () => {
        setDisplayValue(value);
        prevValueRef.current = value;
      },
    });

    return () => {
      controls.stop();
      prevValueRef.current = value;
    };
  }, [value, reduced]);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatMoney(displayValue, currency, { showSign, compact })}
    </span>
  );
};

/**
 * Page transition wrapper with smooth fade and slight vertical glide.
 */
export const PageTransition: React.FC<{
  viewKey: string;
  children: React.ReactNode;
}> = ({ viewKey, children }) => {
  const reduced = useReducedMotion();

  return (
    <motion.div
      key={viewKey}
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_SETTLE }}
    >
      {children}
    </motion.div>
  );
};

/**
 * Staggered grid container and item wrappers for KPI / summary cards.
 */
export const StaggerContainer: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? 'visible' : 'hidden'}
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.045,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const reduced = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: reduced ? { opacity: 1 } : { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.28, ease: EASE_SETTLE },
        },
      }}
      whileHover={reduced ? undefined : { y: -2 }}
      transition={{ duration: 0.16, ease: EASE_SETTLE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Scroll-triggered Intersection Observer reveal for lower-page panels & charts.
 */
export const ScrollReveal: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.3, ease: EASE_SETTLE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Glassmorphism Skeletons for Dashboard, Transactions, and Analytics.
 */
export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="space-y-2">
        <div className="h-7 w-52 rounded-xl glass-card shimmer-box" />
        <div className="h-4 w-64 rounded-lg glass-card shimmer-box" />
      </div>
      <div className="h-10 w-80 rounded-xl glass-card shimmer-box" />
    </div>

    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className={`${i === 0 ? 'col-span-2 md:col-span-1 glass-card-hero' : 'glass-card'} h-28 rounded-2xl p-5 flex flex-col justify-between shimmer-box`}
        >
          <div className="h-3.5 w-24 rounded bg-slate-200/60 dark:bg-white/10" />
          <div className="space-y-2">
            <div className="h-6 w-32 rounded bg-slate-200/80 dark:bg-white/15" />
            <div className="h-3 w-20 rounded bg-slate-200/50 dark:bg-white/10" />
          </div>
        </div>
      ))}
    </div>

    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 h-72 rounded-2xl glass-card p-5 shimmer-box">
        <div className="h-4 w-36 rounded bg-slate-200/70 dark:bg-white/10 mb-3" />
        <div className="h-52 rounded-xl bg-slate-200/40 dark:bg-white/[0.04]" />
      </div>
      <div className="lg:col-span-5 h-72 rounded-2xl glass-card p-5 shimmer-box">
        <div className="h-4 w-36 rounded bg-slate-200/70 dark:bg-white/10 mb-3" />
        <div className="h-52 rounded-xl bg-slate-200/40 dark:bg-white/[0.04]" />
      </div>
    </div>
  </div>
);

export const TransactionsSkeleton: React.FC = () => (
  <div className="rounded-2xl glass-card overflow-hidden divide-y divide-slate-200/60 dark:divide-white/[0.06]">
    {Array.from({ length: 6 }).map((_, idx) => (
      <div key={idx} className="px-5 py-4 flex items-center justify-between gap-4 shimmer-box">
        <div className="flex items-center gap-3.5 flex-1">
          <div className="w-10 h-10 rounded-xl bg-slate-200/70 dark:bg-white/10 shrink-0" />
          <div className="space-y-2 flex-1 max-w-xs">
            <div className="h-4 w-3/4 rounded bg-slate-200/70 dark:bg-white/10" />
            <div className="h-3 w-1/2 rounded bg-slate-200/50 dark:bg-white/[0.06]" />
          </div>
        </div>
        <div className="h-4 w-24 rounded bg-slate-200/70 dark:bg-white/10" />
      </div>
    ))}
  </div>
);

export const AnalyticsSkeleton: React.FC = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading analytics">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-24 rounded-2xl glass-card shimmer-box p-4" />
      ))}
    </div>
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 h-72 rounded-2xl glass-card shimmer-box" />
      <div className="lg:col-span-6 h-72 rounded-2xl glass-card shimmer-box" />
    </div>
  </div>
);

/**
 * Click ripple helper for primary interactive buttons/cards.
 */
export function triggerRipple(e: React.MouseEvent<HTMLElement>) {
  const target = e.currentTarget;
  const rect = target.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const x = e.clientX - rect.left - size / 2;
  const y = e.clientY - rect.top - size / 2;

  const span = document.createElement('span');
  span.style.position = 'absolute';
  span.style.width = `${size}px`;
  span.style.height = `${size}px`;
  span.style.left = `${x}px`;
  span.style.top = `${y}px`;
  span.style.borderRadius = '9999px';
  span.style.background = 'rgba(255, 255, 255, 0.25)';
  span.style.pointerEvents = 'none';
  span.style.transform = 'scale(0)';
  span.style.opacity = '0.7';
  span.style.transition = 'transform 450ms ease-out, opacity 450ms ease-out';

  target.appendChild(span);
  requestAnimationFrame(() => {
    span.style.transform = 'scale(2.1)';
    span.style.opacity = '0';
  });
  setTimeout(() => {
    span.remove();
  }, 460);
}
