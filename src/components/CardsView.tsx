import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Edit2,
  Plus,
  Radio,
  RotateCw,
  Star,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import {
  CARD_NETWORK_LABELS,
  CARD_TYPE_LABELS,
  CardAccentTheme,
  DisplayCard,
} from '../types/finance';
import { ConfirmModal } from './BrandMark';
import { CardModal } from './CardModal';
import { DigitalCard, NetworkLogo } from './DigitalCard';
import { StaggerCard, StaggerContainer, triggerRipple } from './MotionPrimitives';
import { TapToPayPanel } from './TapToPayPanel';

type CardsTab = 'cards' | 'tap';

const ACCENT_ORBS: Record<CardAccentTheme, string> = {
  emerald: 'rgba(16, 185, 129, 0.16)',
  obsidian: 'rgba(148, 163, 184, 0.14)',
  cobalt: 'rgba(59, 130, 246, 0.16)',
  gold: 'rgba(245, 158, 11, 0.16)',
};

export const CardsView: React.FC = () => {
  const { cards, setDefaultCard, deleteCard } = useFinance();
  const reduced = useReducedMotion();

  const [activeTab, setActiveTab] = useState<CardsTab>('cards');
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [flippedCardId, setFlippedCardId] = useState<string | null>(null);
  const [selectedTapCardId, setSelectedTapCardId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<DisplayCard | null>(null);
  const [deletingCard, setDeletingCard] = useState<DisplayCard | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);

  useEffect(() => {
    if (cards.length === 0) {
      setFeaturedIndex(0);
      return;
    }
    if (featuredIndex >= cards.length) {
      setFeaturedIndex(cards.length - 1);
    }
  }, [cards.length, featuredIndex]);

  useEffect(() => {
    if (cards.length === 0) {
      setSelectedTapCardId(null);
      return;
    }
    if (!selectedTapCardId || !cards.some((c) => c.id === selectedTapCardId)) {
      const def = cards.find((c) => c.isDefault) ?? cards[0];
      setSelectedTapCardId(def.id);
    }
  }, [cards, selectedTapCardId]);

  const featuredCard = cards[featuredIndex] ?? cards[0] ?? null;

  const openCreateModal = () => {
    setEditingCard(null);
    setModalOpen(true);
  };

  const openEditModal = (card: DisplayCard) => {
    setEditingCard(card);
    setModalOpen(true);
  };

  const handleSetDefault = async (card: DisplayCard) => {
    if (card.isDefault || settingDefaultId) return;
    setSettingDefaultId(card.id);
    try {
      await setDefaultCard(card.id);
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCard || deletingLoading) return;
    setDeletingLoading(true);
    try {
      await deleteCard(deletingCard.id);
      if (flippedCardId === deletingCard.id) {
        setFlippedCardId(null);
      }
      setDeletingCard(null);
    } finally {
      setDeletingLoading(false);
    }
  };

  const stepCarousel = (delta: number) => {
    if (cards.length <= 1) return;
    setFlippedCardId(null);
    setFeaturedIndex((prev) => (prev + delta + cards.length) % cards.length);
  };

  const defaultCardId = useMemo(
    () => cards.find((c) => c.isDefault)?.id ?? null,
    [cards],
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            My Cards
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage your saved cards and contactless preferences
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Cards view mode"
            className="inline-flex items-center p-1 rounded-xl glass-subtle"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'cards'}
              onClick={() => setActiveTab('cards')}
              className={`min-h-[40px] sm:min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                activeTab === 'cards'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>My Cards ({cards.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tap'}
              onClick={() => setActiveTab('tap')}
              className={`min-h-[40px] sm:min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                activeTab === 'tap'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Tap to Pay</span>
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              openCreateModal();
            }}
            className="ripple-surface btn-emerald-glow min-h-[44px] sm:min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Card</span>
          </button>
        </div>
      </div>

      {activeTab === 'tap' ? (
        <TapToPayPanel
          cards={cards}
          selectedCardId={selectedTapCardId ?? defaultCardId}
          onSelectCard={setSelectedTapCardId}
          onAddCard={openCreateModal}
        />
      ) : cards.length === 0 ? (
        /* Empty Wallet State */
        <div className="glass-card rounded-3xl p-8 sm:p-12 text-center space-y-5 max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl glass-card-hero flex items-center justify-center mx-auto">
            <CreditCard className="w-7 h-7 text-emerald-500" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              No Saved Cards Yet
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Add your debit, credit, or prepaid cards to keep your wallet organized in one place.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={(e) => {
                triggerRipple(e);
                openCreateModal();
              }}
              className="ripple-surface btn-emerald-glow w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-slate-950 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Card</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tap')}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl glass-subtle px-5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/35 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Radio className="w-4 h-4 text-emerald-500" />
              <span>Tap to Pay</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Featured Animated Card Deck */}
          {featuredCard && (
            <div className="glass-card-hero rounded-3xl p-5 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">
                    {featuredCard.nickname?.trim() || CARD_NETWORK_LABELS[featuredCard.network]}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {CARD_TYPE_LABELS[featuredCard.cardType]}
                    {cards.length > 1 ? ` · ${featuredIndex + 1} of ${cards.length}` : ''}
                  </p>
                </div>

                {cards.length > 1 && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => stepCarousel(-1)}
                      aria-label="Previous card"
                      className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl glass-subtle flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 active:scale-95 transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepCarousel(1)}
                      aria-label="Next card"
                      className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl glass-subtle flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 active:scale-95 transition-all cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Card Stage with Smooth Slide & Swipe Support */}
              <div className="flex flex-col items-center space-y-5">
                <div className="w-full flex justify-center overflow-hidden py-1">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={featuredCard.id}
                      initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      drag={cards.length > 1 && !reduced ? 'x' : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.18}
                      onDragEnd={(_, info) => {
                        if (info.offset.x < -55) stepCarousel(1);
                        else if (info.offset.x > 55) stepCarousel(-1);
                      }}
                      className="w-full flex justify-center"
                    >
                      <DigitalCard
                        card={featuredCard}
                        flipped={flippedCardId === featuredCard.id}
                        onToggleFlip={() =>
                          setFlippedCardId((curr) =>
                            curr === featuredCard.id ? null : featuredCard.id,
                          )
                        }
                        interactiveTilt
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Carousel Indicator Dots */}
                {cards.length > 1 && (
                  <div className="flex items-center justify-center gap-2" aria-label="Select card">
                    {cards.map((c, idx) => {
                      const active = idx === featuredIndex;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setFlippedCardId(null);
                            setFeaturedIndex(idx);
                          }}
                          aria-label={`Select ${c.nickname || CARD_NETWORK_LABELS[c.network]} ending in ${c.lastFourDigits}`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            active
                              ? 'w-7 bg-emerald-500'
                              : 'w-2 bg-slate-300 dark:bg-white/20 hover:bg-emerald-400/60'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}

                {/* Featured Card Action Bar */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFlippedCardId((curr) =>
                        curr === featuredCard.id ? null : featuredCard.id,
                      )
                    }
                    className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl glass-subtle text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/35 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{flippedCardId === featuredCard.id ? 'Show Front' : 'Flip Card'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={featuredCard.isDefault || settingDefaultId === featuredCard.id}
                    onClick={() => void handleSetDefault(featuredCard)}
                    className={`min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                      featuredCard.isDefault
                        ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 cursor-default'
                        : 'glass-subtle text-slate-700 dark:text-slate-200 hover:border-emerald-500/35 cursor-pointer'
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        featuredCard.isDefault
                          ? 'text-emerald-500 fill-emerald-500'
                          : 'text-slate-400'
                      }`}
                    />
                    <span>
                      {featuredCard.isDefault
                        ? 'Default Card'
                        : settingDefaultId === featuredCard.id
                          ? 'Updating...'
                          : 'Set as Default'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTapCardId(featuredCard.id);
                      setActiveTab('tap');
                    }}
                    className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl glass-subtle text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/35 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Radio className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Tap to Pay</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(featuredCard)}
                    className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl glass-subtle text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/35 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeletingCard(featuredCard)}
                    className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl glass-subtle text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Saved Cards Grid */}
          <div className="space-y-3">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Saved Cards ({cards.length})
            </h3>

            <StaggerContainer className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {cards.map((card, index) => {
                const isSelected = featuredCard?.id === card.id;
                const exp = `${String(card.expiryMonth).padStart(2, '0')}/${String(
                  card.expiryYear,
                ).slice(-2)}`;
                const orbColor = ACCENT_ORBS[card.accentTheme ?? 'emerald'];
                const nickname = card.nickname?.trim();

                return (
                  <StaggerCard
                    key={card.id}
                    className={`relative overflow-hidden glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all ${
                      isSelected
                        ? 'border-emerald-500/45 ring-1 ring-emerald-500/25'
                        : 'hover:border-emerald-500/25'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl pointer-events-none"
                      style={{ background: orbColor }}
                    />

                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setFlippedCardId(null);
                          setFeaturedIndex(index);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white truncate group-hover:text-emerald-500 transition-colors">
                            {nickname || CARD_NETWORK_LABELS[card.network]}
                          </span>
                          {card.isDefault && (
                            <Star
                              className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500 shrink-0"
                              aria-label="Default card"
                            />
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {CARD_TYPE_LABELS[card.cardType]} · {card.cardholderName}
                        </div>
                      </button>

                      <div className="shrink-0 pt-0.5">
                        <NetworkLogo network={card.network} variant="adaptive" />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setFlippedCardId(null);
                        setFeaturedIndex(index);
                      }}
                      className="relative z-10 flex items-center justify-between gap-3 text-left py-1 cursor-pointer"
                    >
                      <span className="font-mono text-sm font-semibold tracking-wider text-slate-800 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        •••• •••• ••••{' '}
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {card.lastFourDigits}
                        </span>
                      </span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {exp}
                      </span>
                    </button>

                    <div className="relative z-10 flex items-center justify-between gap-2 pt-1">
                      <div>
                        {!card.isDefault ? (
                          <button
                            type="button"
                            disabled={settingDefaultId === card.id}
                            onClick={() => void handleSetDefault(card)}
                            className="min-h-[36px] text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            {settingDefaultId === card.id ? 'Updating...' : 'Set as Default'}
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            Default Card
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(card)}
                          aria-label={`Edit ${nickname || card.cardholderName}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-500 hover:bg-slate-100/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingCard(card)}
                          aria-label={`Delete ${nickname || card.cardholderName}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </StaggerCard>
                );
              })}
            </StaggerContainer>
          </div>
        </div>
      )}

      <CardModal
        open={modalOpen}
        editingCard={editingCard}
        onClose={() => {
          setModalOpen(false);
          setEditingCard(null);
        }}
      />

      <ConfirmModal
        open={Boolean(deletingCard)}
        title="Remove Card"
        message={`Remove "${
          deletingCard?.nickname?.trim() ||
          (deletingCard
            ? `${CARD_NETWORK_LABELS[deletingCard.network]} •••• ${deletingCard.lastFourDigits}`
            : '')
        }" from your wallet?`}
        confirmLabel="Remove Card"
        loading={deletingLoading}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingCard(null)}
      />
    </div>
  );
};
