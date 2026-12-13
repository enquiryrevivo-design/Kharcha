import React, { useId } from 'react';
import { CheckCircle2, Info, AlertCircle, X, Receipt } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CATEGORY_ICONS } from '../lib/defaults';
import { ToastMessage } from '../context/FinanceContext';

const LOGO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const KharchaMonogram: React.FC<{
  className?: string;
  animated?: boolean;
}> = ({ className = 'w-7 h-7', animated = false }) => {
  const uid = useId().replace(/:/g, '');
  const reduced = useReducedMotion();
  const shouldAnimate = animated && !reduced;

  const stemGrad = `k-stem-${uid}`;
  const upperGrad = `k-upper-${uid}`;
  const lowerGrad = `k-lower-${uid}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={stemGrad} x1="9" y1="8" x2="16" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={upperGrad} x1="19" y1="24" x2="39" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#6EE7B7" />
        </linearGradient>
        <linearGradient id={lowerGrad} x1="19" y1="24" x2="39" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>

      {shouldAnimate ? (
        <>
          <motion.path
            d="M9 9.5C9 8.67157 9.67157 8 10.5 8H16V40H10.5C9.67157 40 9 39.3284 9 38.5V9.5Z"
            fill={`url(#${stemGrad})`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: LOGO_EASE }}
          />
          <motion.path
            d="M19 24L30.6 8H39L27.4 24H19Z"
            fill={`url(#${upperGrad})`}
            initial={{ opacity: 0, x: -4, y: 4 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.36, delay: 0.08, ease: LOGO_EASE }}
          />
          <motion.path
            d="M19 24H27.4L39 40H30.6L19 24Z"
            fill={`url(#${lowerGrad})`}
            initial={{ opacity: 0, x: -4, y: -4 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.36, delay: 0.14, ease: LOGO_EASE }}
          />
        </>
      ) : (
        <>
          <path
            d="M9 9.5C9 8.67157 9.67157 8 10.5 8H16V40H10.5C9.67157 40 9 39.3284 9 38.5V9.5Z"
            fill={`url(#${stemGrad})`}
          />
          <path d="M19 24L30.6 8H39L27.4 24H19Z" fill={`url(#${upperGrad})`} />
          <path d="M19 24H27.4L39 40H30.6L19 24Z" fill={`url(#${lowerGrad})`} />
        </>
      )}
    </svg>
  );
};

export const KharchaAppIcon: React.FC<{ className?: string }> = ({
  className = 'w-9 h-9',
}) => {
  const uid = useId().replace(/:/g, '');
  const stemGrad = `ka-stem-${uid}`;
  const upperGrad = `ka-upper-${uid}`;
  const lowerGrad = `ka-lower-${uid}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={stemGrad} x1="12" y1="11" x2="18" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={upperGrad} x1="20" y1="24" x2="36" y2="11" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#6EE7B7" />
        </linearGradient>
        <linearGradient id={lowerGrad} x1="20" y1="24" x2="36" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="11" fill="#0B0F12" />
      <path
        d="M12 12.2C12 11.5373 12.5373 11 13.2 11H17.6V37H13.2C12.5373 37 12 36.4627 12 35.8V12.2Z"
        fill={`url(#${stemGrad})`}
      />
      <path d="M20.2 24L29.6 11H36.4L27 24H20.2Z" fill={`url(#${upperGrad})`} />
      <path d="M20.2 24H27L36.4 37H29.6L20.2 24Z" fill={`url(#${lowerGrad})`} />
    </svg>
  );
};

export const BrandMark: React.FC<{
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'monogram' | 'app-icon';
  layout?: 'horizontal' | 'stacked';
  animated?: boolean;
  wordmarkClassName?: string;
  className?: string;
}> = ({
  size = 'md',
  variant = 'full',
  layout = 'horizontal',
  animated = false,
  wordmarkClassName = '',
  className = '',
}) => {
  const iconDim =
    size === 'xl'
      ? 'w-11 h-11'
      : size === 'lg'
        ? 'w-8 h-8'
        : size === 'sm'
          ? 'w-6 h-6'
          : 'w-7 h-7';

  const textSize =
    size === 'xl'
      ? 'text-2xl sm:text-3xl tracking-[0.08em]'
      : size === 'lg'
        ? 'text-xl tracking-[0.07em]'
        : size === 'sm'
          ? 'text-base tracking-[0.06em]'
          : 'text-lg tracking-[0.06em]';

  const gapClass =
    layout === 'stacked'
      ? 'flex-col gap-3'
      : size === 'sm'
        ? 'gap-2'
        : 'gap-2.5';

  if (variant === 'monogram') {
    return (
      <div className={`inline-flex items-center justify-center select-none ${className}`}>
        <KharchaMonogram className={iconDim} animated={animated} />
      </div>
    );
  }

  if (variant === 'app-icon') {
    return (
      <div className={`inline-flex items-center justify-center select-none ${className}`}>
        <KharchaAppIcon className={iconDim} />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center select-none ${gapClass} ${className}`}>
      <KharchaMonogram className={iconDim} animated={animated} />
      <span
        className={`font-display font-extrabold text-slate-900 dark:text-white leading-none whitespace-nowrap ${textSize} ${wordmarkClassName}`}
      >
        KHARCHA
      </span>
    </div>
  );
};

export const CategoryIcon: React.FC<{
  iconName: string;
  color?: string;
  size?: 'sm' | 'md';
}> = ({ iconName, color = '#10B981', size = 'md' }) => {
  const Icon = CATEGORY_ICONS[iconName] ?? Receipt;
  const boxClass = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl';
  const iconClass = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';
  return (
    <div
      className={`${boxClass} flex items-center justify-center shrink-0 border`}
      style={{
        backgroundColor: `${color}1A`,
        borderColor: `${color}30`,
        color,
      }}
    >
      <Icon className={iconClass} />
    </div>
  );
};

export const ToastStack: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.type === 'error' ? AlertCircle : t.type === 'info' ? Info : CheckCircle2;
          const borderCls =
            t.type === 'error'
              ? 'border-rose-500/35 text-rose-800 dark:text-rose-100'
              : t.type === 'info'
                ? 'border-sky-500/35 text-slate-800 dark:text-slate-100'
                : 'border-emerald-500/35 text-slate-900 dark:text-emerald-50';

          return (
            <motion.div
              key={t.id}
              role="status"
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto glass-panel flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ${borderCls}`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  t.type === 'error'
                    ? 'text-rose-500'
                    : t.type === 'info'
                      ? 'text-sky-500'
                      : 'text-emerald-500'
                }`}
              />
              <span className="flex-1 leading-snug">{t.text}</span>
              <button
                type="button"
                onClick={() => onDismiss(t.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-md opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}> = ({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
  loading = false,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-sm rounded-3xl glass-panel p-6"
          >
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {title}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {message}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="rounded-xl glass-subtle px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/10 transition-colors active:scale-[0.98] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onConfirm}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60 transition-all active:scale-[0.98] shadow-lg shadow-rose-600/25 cursor-pointer"
              >
                {loading ? 'Removing...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
