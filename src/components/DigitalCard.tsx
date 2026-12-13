import React, { useRef, useState } from 'react';
import { RotateCw, Star, Wifi } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  CARD_NETWORK_LABELS,
  CARD_TYPE_LABELS,
  CardAccentTheme,
  CardNetwork,
  DisplayCard,
} from '../types/finance';

interface DigitalCardProps {
  card: DisplayCard;
  flipped?: boolean;
  onToggleFlip?: () => void;
  interactiveTilt?: boolean;
  floating?: boolean;
  compact?: boolean;
  className?: string;
}

const THEME_GRADIENTS: Record<CardAccentTheme, string> = {
  emerald: 'from-[#0d1915] via-[#0d1418] to-[#08120f]',
  obsidian: 'from-[#11151b] via-[#0c1015] to-[#07090c]',
  cobalt: 'from-[#0d1626] via-[#0c131d] to-[#081214]',
  gold: 'from-[#1a160e] via-[#121417] to-[#0b100e]',
};

const NETWORK_GLOW_ORBS: Record<CardNetwork, { primary: string; secondary: string; edge: string }> = {
  visa: {
    primary: 'rgba(16, 185, 129, 0.32)',
    secondary: 'rgba(56, 189, 248, 0.22)',
    edge: 'rgba(16, 185, 129, 0.35)',
  },
  mastercard: {
    primary: 'rgba(16, 185, 129, 0.28)',
    secondary: 'rgba(249, 115, 22, 0.22)',
    edge: 'rgba(52, 211, 153, 0.32)',
  },
  rupay: {
    primary: 'rgba(16, 185, 129, 0.34)',
    secondary: 'rgba(245, 158, 11, 0.20)',
    edge: 'rgba(16, 185, 129, 0.34)',
  },
  other: {
    primary: 'rgba(16, 185, 129, 0.26)',
    secondary: 'rgba(148, 163, 184, 0.20)',
    edge: 'rgba(255, 255, 255, 0.18)',
  },
};

export const NetworkLogo: React.FC<{
  network: CardNetwork;
  variant?: 'card' | 'adaptive';
  className?: string;
}> = ({ network, variant = 'card', className = '' }) => {
  const isAdaptive = variant === 'adaptive';

  if (network === 'visa') {
    return (
      <svg
        viewBox="0 0 72 24"
        className={`h-5 w-auto ${isAdaptive ? 'text-[#1A1F71] dark:text-slate-50' : 'text-slate-50'} ${className}`}
        aria-label="Visa"
      >
        <text
          x="0"
          y="19"
          fill="currentColor"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="800"
          fontStyle="italic"
          fontSize="20"
          letterSpacing="-0.8"
        >
          VISA
        </text>
      </svg>
    );
  }

  if (network === 'mastercard') {
    return (
      <div className={`inline-flex items-center ${className}`} aria-label="Mastercard">
        <svg viewBox="0 0 42 26" className="h-6 w-auto">
          <circle cx="15" cy="13" r="10.5" fill="#EB001B" fillOpacity="0.92" />
          <circle cx="27" cy="13" r="10.5" fill="#F79E1B" fillOpacity="0.88" />
        </svg>
      </div>
    );
  }

  if (network === 'rupay') {
    return (
      <svg
        viewBox="0 0 88 24"
        className={`h-5 w-auto ${isAdaptive ? 'text-slate-900 dark:text-slate-50' : 'text-slate-50'} ${className}`}
        aria-label="RuPay"
      >
        <text
          x="0"
          y="18"
          fill="currentColor"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="800"
          fontStyle="italic"
          fontSize="17"
          letterSpacing="-0.3"
        >
          RuPay
        </text>
        <polygon points="64,5 74,12 64,19" fill="#F97316" />
        <polygon points="71,5 81,12 71,19" fill="#10B981" />
      </svg>
    );
  }

  return (
    <span
      className={`font-display text-xs font-bold tracking-widest uppercase ${
        isAdaptive ? 'text-emerald-600 dark:text-emerald-300/90' : 'text-emerald-300/90'
      } ${className}`}
    >
      KHARCHA
    </span>
  );
};

export const DigitalCard: React.FC<DigitalCardProps> = ({
  card,
  flipped = false,
  onToggleFlip,
  interactiveTilt = true,
  floating = false,
  compact = false,
  className = '',
}) => {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });

  const accent: CardAccentTheme = card.accentTheme ?? 'emerald';
  const orb = NETWORK_GLOW_ORBS[card.network];
  const gradientBg = THEME_GRADIENTS[accent];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || !interactiveTilt || e.pointerType !== 'mouse') return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 14;
    const rx = (0.5 - py) * 14;
    setTilt({
      rx,
      ry,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      hovering: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });
  };

  const expStr = `${String(card.expiryMonth).padStart(2, '0')}/${String(card.expiryYear).slice(-2)}`;
  const nickname = card.nickname?.trim();
  const cardTypeLabel = CARD_TYPE_LABELS[card.cardType];

  return (
    <motion.div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      animate={floating && !reduced ? { y: [0, -6, 0] } : { y: 0 }}
      transition={
        floating && !reduced
          ? { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }
          : undefined
      }
      className={`relative w-full max-w-[400px] aspect-[1.586/1] select-none [perspective:1200px] active:scale-[0.985] transition-transform duration-150 ${className}`}
    >
      {/* Subtle Emerald Halo Behind Card */}
      <div
        aria-hidden="true"
        className="absolute -inset-2 rounded-[26px] blur-xl transition-opacity duration-300 pointer-events-none"
        style={{
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, ${orb.primary}, transparent 68%)`,
          opacity: tilt.hovering || card.isDefault ? 0.65 : 0.32,
        }}
      />

      {/* 3D Tilt & Flip Wrapper */}
      <motion.div
        animate={{
          rotateX: flipped ? 0 : tilt.rx,
          rotateY: flipped ? 180 : tilt.ry,
        }}
        transition={{
          type: 'spring',
          stiffness: reduced ? 500 : 210,
          damping: 24,
          mass: 0.7,
        }}
        className="relative w-full h-full [transform-style:preserve-3d]"
      >
        {/* FRONT FACE */}
        <div
          className={`absolute inset-0 rounded-[22px] overflow-hidden bg-gradient-to-br ${gradientBg} border backdrop-blur-xl [backface-visibility:hidden] flex flex-col justify-between ${
            compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
          }`}
          style={{
            borderColor: tilt.hovering ? orb.edge : 'rgba(255, 255, 255, 0.14)',
            boxShadow:
              'inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 22px 44px -18px rgba(0, 0, 0, 0.85)',
          }}
        >
          {/* Ambient Mesh Orbs */}
          <div
            aria-hidden="true"
            className="absolute -top-14 -right-12 w-48 h-48 rounded-full blur-2xl pointer-events-none"
            style={{ background: orb.primary }}
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-16 -left-10 w-44 h-44 rounded-full blur-2xl pointer-events-none"
            style={{ background: orb.secondary }}
          />

          {/* Pointer Parallax Specular Light */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              opacity: tilt.hovering ? 0.55 : 0.18,
              background: `radial-gradient(circle 220px at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.18), transparent 70%)`,
            }}
          />

          {/* Animated Light Reflection Sweep */}
          {!reduced && (
            <motion.div
              aria-hidden="true"
              animate={{ x: ['-130%', '220%'] }}
              transition={{ duration: 5.5, repeat: Infinity, repeatDelay: 4.5, ease: 'easeInOut' }}
              className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent pointer-events-none"
            />
          )}

          {/* Top Row: EMV Chip + Contactless Icon + Nickname / Type + Actions */}
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <svg viewBox="0 0 40 30" className="w-9 h-7 shrink-0" aria-hidden="true">
                <defs>
                  <linearGradient id={`chip-${card.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="50%" stopColor="#D97706" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                </defs>
                <rect
                  x="1"
                  y="1"
                  width="38"
                  height="28"
                  rx="6"
                  fill={`url(#chip-${card.id})`}
                  fillOpacity="0.9"
                />
                <path
                  d="M1 11h12m14 0h12M1 19h12m14 0h12M14 1v28M26 1v28"
                  stroke="rgba(15,23,42,0.45)"
                  strokeWidth="1.2"
                  fill="none"
                />
              </svg>

              <Wifi className="w-4 h-4 text-emerald-300/75 rotate-90 shrink-0" aria-hidden="true" />

              <div className="min-w-0">
                {nickname ? (
                  <>
                    <div className="text-xs sm:text-sm font-semibold text-white/95 truncate">
                      {nickname}
                    </div>
                    <div className="text-[10px] text-slate-300/80 truncate">
                      {cardTypeLabel}
                      {card.isDefault ? ' · Default' : ''}
                    </div>
                  </>
                ) : (
                  <div className="text-xs font-medium text-slate-200/90 truncate">
                    {cardTypeLabel}
                    {card.isDefault ? ' · Default' : ''}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {card.isDefault && (
                <Star
                  className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400"
                  aria-label="Default card"
                />
              )}
              {onToggleFlip && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFlip();
                  }}
                  aria-label="Flip card"
                  className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] text-slate-200 transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Middle Row: Masked Card Number */}
          <div className="relative z-10 my-auto pt-1">
            <div className="flex items-center gap-2.5 sm:gap-3.5 font-mono text-[15px] sm:text-lg font-semibold tracking-[0.12em] text-white/95 tabular-nums whitespace-nowrap">
              <span>••••</span>
              <span>••••</span>
              <span>••••</span>
              <span className="text-emerald-300">{card.lastFourDigits}</span>
            </div>
          </div>

          {/* Bottom Row: Cardholder Name, Expiry Date, Network Branding */}
          <div className="relative z-10 flex items-end justify-between gap-3">
            <div className="flex items-end gap-5 sm:gap-6 min-w-0">
              <div className="min-w-0">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Cardholder
                </div>
                <div className="text-xs sm:text-sm font-medium text-white truncate max-w-[160px] sm:max-w-[190px] uppercase tracking-wide">
                  {card.cardholderName}
                </div>
              </div>
              <div className="shrink-0">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Expires
                </div>
                <div className="text-xs sm:text-sm font-mono font-medium text-white tabular-nums">
                  {expStr}
                </div>
              </div>
            </div>

            <div className="shrink-0 flex items-center">
              <NetworkLogo network={card.network} />
            </div>
          </div>
        </div>

        {/* BACK FACE */}
        <div
          className={`absolute inset-0 rounded-[22px] overflow-hidden bg-gradient-to-br ${gradientBg} border border-white/15 backdrop-blur-xl [backface-visibility:hidden] [transform:rotateY(180deg)] flex flex-col justify-between ${
            compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
          }`}
          style={{
            boxShadow:
              'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 22px 44px -18px rgba(0, 0, 0, 0.85)',
          }}
        >
          <div
            aria-hidden="true"
            className="absolute -top-14 -left-12 w-48 h-48 rounded-full blur-2xl pointer-events-none"
            style={{ background: orb.primary }}
          />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white/95 truncate">
                {nickname || CARD_NETWORK_LABELS[card.network]}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">{cardTypeLabel}</div>
            </div>
            {onToggleFlip && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFlip();
                }}
                aria-label="Show front of card"
                className="p-1.5 rounded-lg bg-white/[0.1] hover:bg-white/[0.18] text-slate-200 transition-colors cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="relative z-10 rounded-xl bg-white/[0.08] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs font-mono text-slate-200 tracking-wider tabular-nums">
              •••• •••• •••• {card.lastFourDigits}
            </span>
            <span className="text-xs font-mono text-emerald-300 font-semibold tabular-nums">
              CVV •••
            </span>
          </div>

          <div className="relative z-10 flex items-end justify-between gap-3">
            <div className="flex items-end gap-5 min-w-0">
              <div className="min-w-0">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Cardholder
                </div>
                <div className="text-xs font-medium text-white truncate max-w-[165px] uppercase tracking-wide">
                  {card.cardholderName}
                </div>
              </div>
              <div className="shrink-0">
                <div className="text-[9px] uppercase tracking-wider text-slate-400">
                  Expires
                </div>
                <div className="text-xs font-mono font-medium text-white tabular-nums">
                  {expStr}
                </div>
              </div>
            </div>

            <NetworkLogo network={card.network} className="opacity-90" />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
