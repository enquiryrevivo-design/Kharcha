import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, Loader2, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  CARD_NETWORK_LABELS,
  CARD_TYPE_LABELS,
  CardAccentTheme,
  CardNetwork,
  CardType,
  DisplayCard,
  FIELD_LIMITS,
} from '../types/finance';
import { DigitalCard } from './DigitalCard';
import { triggerRipple } from './MotionPrimitives';

interface CardModalProps {
  open: boolean;
  editingCard: DisplayCard | null;
  onClose: () => void;
}

const ACCENT_THEMES: Array<{ id: CardAccentTheme; label: string; swatch: string }> = [
  { id: 'emerald', label: 'Emerald', swatch: '#10B981' },
  { id: 'obsidian', label: 'Obsidian', swatch: '#334155' },
  { id: 'cobalt', label: 'Cobalt', swatch: '#3B82F6' },
  { id: 'gold', label: 'Gold', swatch: '#D97706' },
];

function detectNetworkFromPrefix(digits: string): CardNetwork | null {
  if (!digits) return null;
  if (digits.startsWith('4')) return 'visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(digits)) return 'mastercard';
  if (/^(60|6521|6522|81|82|508)/.test(digits)) return 'rupay';
  return null;
}

function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export const CardModal: React.FC<CardModalProps> = ({ open, editingCard, onClose }) => {
  const { user, saveCard } = useFinance();
  const reduced = useReducedMotion();

  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: 16 }, (_, idx) => currentYear + idx),
    [currentYear],
  );

  const [cardholderName, setCardholderName] = useState('');
  const [nickname, setNickname] = useState('');
  const [cardType, setCardType] = useState<CardType>('debit');
  const [network, setNetwork] = useState<CardNetwork>('visa');
  const [cardNumberInput, setCardNumberInput] = useState('');
  const [cvvInput, setCvvInput] = useState('');
  const [expiryMonth, setExpiryMonth] = useState(12);
  const [expiryYear, setExpiryYear] = useState(currentYear + 3);
  const [accentTheme, setAccentTheme] = useState<CardAccentTheme>('emerald');
  const [isDefault, setIsDefault] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedDone, setSavedDone] = useState(false);
  const [error, setError] = useState('');

  // Always wipe sensitive transient inputs (cardNumberInput, cvvInput) on open or close
  useEffect(() => {
    if (!open) {
      setCardNumberInput('');
      setCvvInput('');
      setError('');
      setSavedDone(false);
      return;
    }

    setError('');
    setSavedDone(false);
    setCardNumberInput('');
    setCvvInput('');

    if (editingCard) {
      setCardholderName(editingCard.cardholderName);
      setNickname(editingCard.nickname || '');
      setCardType(editingCard.cardType);
      setNetwork(editingCard.network);
      setExpiryMonth(editingCard.expiryMonth);
      setExpiryYear(editingCard.expiryYear);
      setAccentTheme(editingCard.accentTheme ?? 'emerald');
      setIsDefault(editingCard.isDefault);
    } else {
      setCardholderName(user?.displayName || '');
      setNickname('');
      setCardType('debit');
      setNetwork('visa');
      setExpiryMonth(12);
      setExpiryYear(currentYear + 3);
      setAccentTheme('emerald');
      setIsDefault(false);
    }
  }, [open, editingCard, user?.displayName, currentYear]);

  const handleCardNumberChange = (val: string) => {
    const formatted = formatCardNumberInput(val);
    setCardNumberInput(formatted);
    const digits = formatted.replace(/\D/g, '');
    const detected = detectNetworkFromPrefix(digits);
    if (detected) {
      setNetwork(detected);
    }
  };

  const previewLastFour = editingCard
    ? editingCard.lastFourDigits
    : cardNumberInput.replace(/\D/g, '').slice(-4).padStart(4, '•');

  const previewCard: DisplayCard = {
    id: editingCard?.id || 'preview',
    userId: user?.uid || 'preview',
    nickname: nickname.trim() || undefined,
    cardholderName: cardholderName.trim() || user?.displayName || 'Your Name',
    cardType,
    network,
    lastFourDigits: previewLastFour,
    expiryMonth,
    expiryYear,
    accentTheme,
    isDefault,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || savedDone) return;
    setError('');

    const cleanHolder = cardholderName.trim();
    if (!cleanHolder) {
      setError('Please enter the cardholder name.');
      return;
    }

    let lastFour = editingCard?.lastFourDigits ?? '';
    if (!editingCard) {
      const digitsOnly = cardNumberInput.replace(/\D/g, '');
      if (digitsOnly.length < 4) {
        setError('Please enter a valid card number.');
        return;
      }
      lastFour = digitsOnly.slice(-4);

      if (cvvInput && !/^[0-9]{3,4}$/.test(cvvInput)) {
        setError('Please enter a valid 3 or 4 digit CVV.');
        return;
      }
    }

    // Immediately scrub raw PAN & CVV from local state before async persistence
    setCardNumberInput('');
    setCvvInput('');

    setSaving(true);
    try {
      await saveCard(
        {
          nickname: nickname.trim() || undefined,
          cardholderName: cleanHolder,
          cardType,
          network,
          lastFourDigits: lastFour,
          expiryMonth,
          expiryYear,
          accentTheme,
          isDefault,
        },
        editingCard?.id,
      );
      setSavedDone(true);
      setTimeout(() => {
        onClose();
      }, 420);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save card.');
    } finally {
      setSaving(false);
    }
  };

  const handleSafeClose = () => {
    setCardNumberInput('');
    setCvvInput('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md sm:p-4"
          onClick={handleSafeClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="card-modal-title"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto overscroll-contain pb-safe rounded-t-3xl sm:rounded-3xl glass-panel"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/70 dark:border-white/[0.08]">
              <h2
                id="card-modal-title"
                className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2"
              >
                <CreditCard className="w-4 h-4 text-emerald-500" />
                {editingCard ? 'Edit Card' : 'Add New Card'}
              </h2>
              <button
                type="button"
                onClick={handleSafeClose}
                aria-label="Close card modal"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="p-5 sm:p-6 space-y-4">
              {/* Live Card */}
              <div className="flex justify-center">
                <DigitalCard
                  card={previewCard}
                  interactiveTilt={false}
                  compact
                  className="max-w-[330px]"
                />
              </div>

              {/* Security Notice */}
              <div className="rounded-xl glass-subtle p-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  For your security, only your card nickname, network, type, last 4 digits, and
                  expiry date are saved. Full card numbers and CVV are never stored.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Cardholder Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.CARD_HOLDER_MAX}
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    placeholder="Name on card"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Card Nickname (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.CARD_NICKNAME_MAX}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="e.g. Daily Spend"
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Card Type
                  </label>
                  <select
                    value={cardType}
                    onChange={(e) => setCardType(e.target.value as CardType)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {Object.entries(CARD_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Card Network
                  </label>
                  <select
                    value={network}
                    onChange={(e) => setNetwork(e.target.value as CardNetwork)}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {Object.entries(CARD_NETWORK_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!editingCard ? (
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Card Number
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                      maxLength={23}
                      value={cardNumberInput}
                      onChange={(e) => handleCardNumberChange(e.target.value)}
                      placeholder="4111 2222 3333 4444"
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      CVV
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={4}
                      value={cvvInput}
                      onChange={(e) => setCvvInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="•••"
                      className="w-full min-h-[44px] rounded-xl glass-subtle px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-xl glass-subtle px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Card Number</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    •••• •••• •••• {editingCard.lastFourDigits}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Expiry Month
                  </label>
                  <select
                    value={expiryMonth}
                    onChange={(e) => setExpiryMonth(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                      <option key={m} value={m}>
                        {String(m).padStart(2, '0')}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Expiry Year
                  </label>
                  <select
                    value={expiryYear}
                    onChange={(e) => setExpiryYear(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl glass-subtle px-3 text-sm font-mono text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                  Card Style
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {ACCENT_THEMES.map((t) => {
                    const active = accentTheme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAccentTheme(t.id)}
                        className={`min-h-[40px] rounded-xl border px-2 flex items-center justify-center gap-1.5 text-xs font-medium transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'glass-subtle text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-xl glass-subtle p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-500"
                />
                <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  Set as default card
                </span>
              </label>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleSafeClose}
                  className="min-h-[46px] rounded-xl glass-subtle px-5 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || savedDone}
                  onClick={(e) => triggerRipple(e)}
                  className="ripple-surface btn-emerald-glow flex-1 min-h-[46px] rounded-xl px-5 text-sm font-semibold text-slate-950 inline-flex items-center justify-center gap-2 disabled:opacity-75 cursor-pointer"
                >
                  {savedDone ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Saved</span>
                    </>
                  ) : saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : editingCard ? (
                    'Save Changes'
                  ) : (
                    'Save Card'
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
