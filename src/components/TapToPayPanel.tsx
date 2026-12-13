import React, { useEffect, useId, useRef, useState } from 'react';
import { CreditCard, Plus, Radio, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CARD_NETWORK_LABELS, DisplayCard } from '../types/finance';
import { triggerRipple } from './MotionPrimitives';

interface TapToPayPanelProps {
  cards: DisplayCard[];
  selectedCardId: string | null;
  onSelectCard: (id: string) => void;
  onAddCard: () => void;
}

const PARTICLES = [
  { id: 1, x: '14%', y: '20%', size: 4, delay: 0, dur: 4.8 },
  { id: 2, x: '84%', y: '18%', size: 5, delay: 0.9, dur: 5.6 },
  { id: 3, x: '10%', y: '72%', size: 5, delay: 0.4, dur: 5.2 },
  { id: 4, x: '88%', y: '70%', size: 4, delay: 1.5, dur: 6.0 },
  { id: 5, x: '28%', y: '12%', size: 3, delay: 1.9, dur: 5.1 },
  { id: 6, x: '72%', y: '82%', size: 4, delay: 0.7, dur: 5.7 },
  { id: 7, x: '22%', y: '50%', size: 3, delay: 2.3, dur: 6.2 },
  { id: 8, x: '78%', y: '44%', size: 3, delay: 1.2, dur: 4.9 },
];

export const TapToPayPanel: React.FC<TapToPayPanelProps> = ({
  cards,
  selectedCardId,
  onSelectCard,
  onAddCard,
}) => {
  const reduced = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const [scanning, setScanning] = useState(false);
  const [comingSoonOpen, setComingSoonOpen] = useState(false);
  const scanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current !== null) {
        window.clearTimeout(scanTimerRef.current);
      }
    };
  }, []);

  const activeCard =
    cards.find((c) => c.id === selectedCardId) ||
    cards.find((c) => c.isDefault) ||
    cards[0] ||
    null;

  // Contactless Coming Soon flow (strictly no NFC hardware or payment execution)
  const handleTapToPayClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerRipple(e);
    if (scanning) return;

    if (reduced) {
      setComingSoonOpen(true);
      return;
    }

    setScanning(true);
    scanTimerRef.current = window.setTimeout(() => {
      setScanning(false);
      setComingSoonOpen(true);
    }, 950);
  };

  return (
    <div className="w-full min-h-[calc(100dvh-18rem)] sm:min-h-[calc(100dvh-16rem)] flex items-center justify-center py-0 sm:py-2">
      {/* Main Deep Charcoal Glassmorphism Container */}
      <section
        aria-label="Tap to Pay"
        className="relative w-full max-w-xl mx-auto rounded-[28px] sm:rounded-[32px] border border-emerald-500/25 bg-gradient-to-b from-[#0E1417]/95 via-[#0A0F12]/92 to-[#070B0E]/96 backdrop-blur-2xl px-4 py-5 sm:px-8 sm:py-8"
        style={{
          boxShadow:
            'inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 0 -1px 0 rgba(16, 185, 129, 0.12), 0 24px 60px -18px rgba(0, 0, 0, 0.8), 0 0 42px -16px rgba(16, 185, 129, 0.24)',
        }}
      >
        {/* Clipped Ambient Lighting, Light Reflection & Particles Layer */}
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden rounded-[28px] sm:rounded-[32px] pointer-events-none"
        >
          {/* Soft Emerald Ambient Glow */}
          <motion.div
            animate={
              reduced
                ? undefined
                : {
                    scale: scanning ? [1, 1.16, 1] : [1, 1.07, 1],
                    opacity: scanning ? [0.45, 0.78, 0.45] : [0.26, 0.4, 0.26],
                  }
            }
            transition={{ duration: scanning ? 0.9 : 5.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(16, 185, 129, 0.36) 0%, rgba(16, 185, 129, 0.10) 40%, transparent 72%)',
            }}
          />

          {/* Subtle Moving Light Reflection Sweep */}
          {!reduced && (
            <motion.div
              animate={{ x: ['-120%', '220%'] }}
              transition={{ duration: 6.5, repeat: Infinity, repeatDelay: 3.5, ease: 'easeInOut' }}
              className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-emerald-200/[0.05] to-transparent"
            />
          )}

          {/* Subtle Floating Light Particles */}
          {!reduced &&
            PARTICLES.map((p) => (
              <motion.span
                key={p.id}
                style={{ left: p.x, top: p.y, width: p.size, height: p.size }}
                animate={{ y: [0, -12, 0], opacity: [0.2, 0.72, 0.2] }}
                transition={{
                  duration: p.dur,
                  delay: p.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute rounded-full bg-emerald-400/75 blur-[0.5px]"
              />
            ))}
        </div>

        {/* Balanced Vertically Centered Content */}
        <div className="relative z-10 flex flex-col items-center text-center gap-5 sm:gap-6">
          {/* TOP SECTION */}
          <header className="w-full space-y-1.5 px-1">
            <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-emerald-400">
              CONTACTLESS PAYMENTS
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance leading-tight">
              Tap to Pay
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xs sm:max-w-sm mx-auto leading-relaxed">
              A smarter way to pay is coming.
            </p>
          </header>

          {/* CENTER SECTION: Large Animated NFC Icon & Smartphone Illustration */}
          <div className="relative flex items-center justify-center w-48 h-48 sm:w-56 sm:h-56 shrink-0">
            {/* Pulsing Emerald Glow Behind NFC Hub */}
            <motion.div
              aria-hidden="true"
              animate={
                reduced
                  ? undefined
                  : {
                      scale: scanning ? [0.92, 1.2, 0.92] : [0.92, 1.08, 0.92],
                      opacity: scanning ? [0.45, 0.82, 0.45] : [0.28, 0.5, 0.28],
                    }
              }
              transition={{ duration: scanning ? 0.85 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-4 rounded-full blur-2xl pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(16, 185, 129, 0.52) 0%, rgba(16, 185, 129, 0.14) 55%, transparent 78%)',
              }}
            />

            {/* Expanding Concentric Emerald Signal Rings */}
            {!reduced &&
              [0, 1, 2, 3].map((ring) => (
                <motion.span
                  key={ring}
                  aria-hidden="true"
                  initial={{ scale: 0.48, opacity: 0.6 }}
                  animate={{
                    scale: scanning ? [0.48, 1.38] : [0.5, 1.24],
                    opacity: scanning ? [0.75, 0] : [0.48, 0],
                  }}
                  transition={{
                    duration: scanning ? 1.0 : 2.8,
                    delay: ring * (scanning ? 0.22 : 0.68),
                    repeat: Infinity,
                    ease: 'easeOut',
                  }}
                  className="absolute inset-2 rounded-full border border-emerald-400/55 pointer-events-none"
                />
              ))}

            {/* Rotating Light Reflection Ring */}
            {!reduced && (
              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: scanning ? 1.3 : 7, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-6 sm:inset-7 rounded-full pointer-events-none"
                style={{
                  background:
                    'conic-gradient(from 0deg, transparent 0deg, transparent 215deg, rgba(52, 211, 153, 0.88) 335deg, transparent 360deg)',
                  WebkitMask:
                    'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))',
                  mask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))',
                }}
              />
            )}

            {/* Gentle Floating Smartphone + Large NFC Waves Composition */}
            <motion.div
              animate={
                reduced
                  ? undefined
                  : scanning
                    ? { y: [0, -5, 0], scale: [1, 1.05, 1] }
                    : { y: [0, -6, 0], rotate: [-0.6, 0.6, -0.6] }
              }
              transition={{
                duration: scanning ? 0.65 : 4.2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="relative z-10 w-32 h-32 sm:w-36 sm:h-36 rounded-[28px] border border-emerald-400/35 bg-gradient-to-b from-[#132024]/95 to-[#0A1114]/95 flex items-center justify-center shadow-2xl"
              style={{
                boxShadow:
                  'inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 16px 36px -12px rgba(0, 0, 0, 0.85), 0 0 26px -8px rgba(16, 185, 129, 0.45)',
              }}
            >
              {/* Custom Smartphone + Large NFC Wave SVG */}
              <svg
                viewBox="0 0 120 120"
                className="w-24 h-24 sm:w-28 sm:h-28"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`phoneBody-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1E293B" />
                    <stop offset="100%" stopColor="#090D11" />
                  </linearGradient>
                  <linearGradient id={`phoneScreen-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0F2A22" />
                    <stop offset="55%" stopColor="#0B1418" />
                    <stop offset="100%" stopColor="#08120F" />
                  </linearGradient>
                  <linearGradient id={`nfcStroke-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6EE7B7" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>

                {/* Smartphone Chassis */}
                <rect
                  x="22"
                  y="14"
                  width="54"
                  height="92"
                  rx="12"
                  fill={`url(#phoneBody-${uid})`}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.6"
                />
                {/* Screen Surface */}
                <rect
                  x="26.5"
                  y="19"
                  width="45"
                  height="82"
                  rx="8.5"
                  fill={`url(#phoneScreen-${uid})`}
                  stroke="rgba(16,185,129,0.25)"
                  strokeWidth="1"
                />
                {/* Top Speaker Notch */}
                <rect x="42" y="22.5" width="14" height="3" rx="1.5" fill="#0F172A" />

                {/* Mini KHARCHA Card Silhouette Inside Phone Screen */}
                <rect
                  x="31"
                  y="38"
                  width="36"
                  height="23"
                  rx="4"
                  fill="rgba(16,185,129,0.18)"
                  stroke="rgba(52,211,153,0.55)"
                  strokeWidth="1"
                />
                <rect x="34.5" y="43" width="7" height="5" rx="1" fill="#FBBF24" fillOpacity="0.85" />
                <circle cx="59" cy="54" r="3" fill="#34D399" fillOpacity="0.85" />

                {/* Screen Bottom Touch Indicator */}
                <circle
                  cx="49"
                  cy="79"
                  r="6.5"
                  stroke="rgba(52,211,153,0.45)"
                  strokeWidth="1.4"
                />
                <circle cx="49" cy="79" r="2.5" fill="#10B981" />

                {/* Large Animated NFC Contactless Signal Waves */}
                <motion.path
                  d="M78 46C83 51.5 83 60.5 78 66"
                  stroke={`url(#nfcStroke-${uid})`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  animate={
                    reduced
                      ? undefined
                      : { opacity: scanning ? [0.3, 1, 0.3] : [0.4, 1, 0.4] }
                  }
                  transition={{
                    duration: scanning ? 0.65 : 1.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
                <motion.path
                  d="M86 38C94 47.5 94 64.5 86 74"
                  stroke={`url(#nfcStroke-${uid})`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  animate={
                    reduced
                      ? undefined
                      : { opacity: scanning ? [0.25, 1, 0.25] : [0.3, 0.95, 0.3] }
                  }
                  transition={{
                    duration: scanning ? 0.65 : 1.8,
                    delay: 0.22,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
                <motion.path
                  d="M94 30C105 43.5 105 68.5 94 82"
                  stroke={`url(#nfcStroke-${uid})`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  animate={
                    reduced
                      ? undefined
                      : { opacity: scanning ? [0.2, 1, 0.2] : [0.2, 0.9, 0.2] }
                  }
                  transition={{
                    duration: scanning ? 0.65 : 1.8,
                    delay: 0.44,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              </svg>
            </motion.div>
          </div>

          {/* BOTTOM SECTION */}
          <div className="w-full max-w-xs sm:max-w-sm mx-auto flex flex-col items-center gap-3.5">
            {/* Compact Saved Card Selection (Preserves Firebase Card Integration) */}
            {activeCard ? (
              cards.length > 1 ? (
                <div className="w-full">
                  <label htmlFor="tap-card-select" className="sr-only">
                    Select card for Tap to Pay
                  </label>
                  <select
                    id="tap-card-select"
                    value={activeCard.id}
                    onChange={(e) => onSelectCard(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-white/10 bg-white/[0.05] px-3.5 text-xs sm:text-sm text-slate-100 focus:border-emerald-400 focus:outline-none cursor-pointer"
                  >
                    {cards.map((c) => (
                      <option key={c.id} value={c.id} className="bg-[#0E1417] text-slate-100">
                        {(c.nickname?.trim() || c.cardholderName)} · {CARD_NETWORK_LABELS[c.network]}{' '}
                        •••• {c.lastFourDigits}
                        {c.isDefault ? ' (Default)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="text-xs text-slate-300 font-medium tabular-nums truncate max-w-full">
                  {activeCard.nickname?.trim() || CARD_NETWORK_LABELS[activeCard.network]} · ••••{' '}
                  <span className="font-mono text-emerald-300">{activeCard.lastFourDigits}</span>
                </div>
              )
            ) : (
              <button
                type="button"
                onClick={onAddCard}
                className="min-h-[40px] px-3 text-xs font-medium text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add a card to your wallet</span>
              </button>
            )}

            {/* Large Emerald Gradient Button */}
            <motion.button
              type="button"
              onClick={handleTapToPayClick}
              disabled={scanning}
              whileHover={reduced ? undefined : { scale: 1.015 }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              className="ripple-surface btn-emerald-glow w-full min-h-[52px] sm:min-h-[56px] rounded-2xl px-6 text-sm sm:text-base font-display font-bold tracking-wider text-slate-950 inline-flex items-center justify-center gap-2.5 disabled:opacity-85 whitespace-nowrap cursor-pointer"
            >
              <Radio className={`w-5 h-5 shrink-0 ${scanning && !reduced ? 'animate-pulse' : ''}`} />
              <span>{scanning ? 'CONNECTING...' : 'TAP TO PAY'}</span>
            </motion.button>

            {/* Supporting Copy + Subtle Coming Soon Label */}
            <div className="space-y-1">
              <p className="text-xs text-slate-300">
                Contactless payments are coming soon.
              </p>
              <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-emerald-400/90">
                Coming Soon
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* COMING SOON Modal */}
      <AnimatePresence>
        {comingSoonOpen && (
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
            onClick={() => setComingSoonOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="tap-coming-soon-title"
              initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-emerald-500/25 bg-[#0D1317]/95 backdrop-blur-2xl p-6 sm:p-7 text-center space-y-5 relative overflow-hidden"
              style={{
                boxShadow:
                  'inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 24px 60px -16px rgba(0, 0, 0, 0.85)',
              }}
            >
              <button
                type="button"
                onClick={() => setComingSoonOpen(false)}
                aria-label="Close"
                className="absolute top-3 right-3 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Glowing NFC Icon Inside Modal */}
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                {!reduced && (
                  <>
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [0.78, 1.4], opacity: [0.6, 0] }}
                      transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inset-1 rounded-full border border-emerald-400/60"
                    />
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [0.78, 1.4], opacity: [0.55, 0] }}
                      transition={{ duration: 1.9, delay: 0.9, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inset-1 rounded-full border border-emerald-400/45"
                    />
                  </>
                )}
                <div
                  className="relative w-16 h-16 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 flex items-center justify-center"
                  style={{
                    boxShadow: '0 0 28px -4px rgba(16, 185, 129, 0.5)',
                  }}
                >
                  <Radio className="w-7 h-7 text-emerald-400" />
                  <CreditCard className="w-3.5 h-3.5 text-emerald-200 absolute bottom-2 right-2" />
                </div>
              </div>

              <div className="space-y-2">
                <h3
                  id="tap-coming-soon-title"
                  className="font-display text-xl font-bold tracking-wider text-white"
                >
                  COMING SOON
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Actual contactless payments are not yet available. We&apos;re working on bringing
                  Tap to Pay to KHARCHA.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setComingSoonOpen(false)}
                className="btn-emerald-glow w-full min-h-[46px] rounded-xl text-sm font-semibold text-slate-950 cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
