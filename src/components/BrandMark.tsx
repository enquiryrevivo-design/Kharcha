import React from 'react';
import { CheckCircle2, Info, AlertCircle, X, Receipt } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CATEGORY_ICONS } from '../lib/defaults';
import { ToastMessage } from '../context/FinanceContext';

export const BrandMark: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const dim = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${dim} rounded-xl glass-card-hero flex items-center justify-center shrink-0`}
      >
        <svg viewBox="0 0 40 40" className="w-5 h-5" fill="none" aria-hidden="true">
          <path
            d="M12 9V31"
            stroke="currentColor"
            className="text-slate-900 dark:text-slate-50"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M28 10L17 20L28 30"
            stroke="#10B981"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="10" r="2.2" fill="#34D399" />
        </svg>
      </div>
      <div className="min-w-0">
        <span className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-lg leading-none block whitespace-nowrap">
          KHARCHA
        </span>
      </div>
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
