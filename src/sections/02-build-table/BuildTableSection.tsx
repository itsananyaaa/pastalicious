import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronUp, Leaf, Plus, Sparkles, Trash2, UtensilsCrossed } from 'lucide-react';
import { SectionShell } from '@/components/layout/SectionShell';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { Button } from '@/components/ui/Button';
import { PriceTag } from '@/components/ui/PriceTag';
import { Sheet } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { VegMark } from '@/components/ui/VegMark';
import type { Dish } from '@/data/types';
import { formatINR } from '@/lib/format';
import { ATELIER_EASE, useReducedMotion } from '@/lib/motion';
import {
  calcPreorderTotal,
  getDessertDishes,
  getDishesByCategory,
  getDrinkDishes,
  getPreorderLines,
} from '@/lib/selectors';
import { usePreorderStore } from '@/state/preorder.store';

type TabKey = 'antipasti' | 'signature-pasta' | 'risotto-sides' | 'dolci' | 'beverages';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'antipasti', label: 'Antipasti' },
  { key: 'signature-pasta', label: 'Signature & Handmade Pasta' },
  { key: 'risotto-sides', label: 'Risotto & Sides' },
  { key: 'dolci', label: 'Desserts' },
  { key: 'beverages', label: 'Drinks' },
];

interface PlacedTableSlot {
  dish: Dish;
  leftPct: number;
  topPct: number;
  sizeClass: string;
}

const LINEN_CENTER_X = 49.71;
const LINEN_CENTER_Y = 50.0;

/**
 * Computes geometrically centered, non-overlapping circular coordinates around the measured
 * center of the linen placemat `(49.71%, 50.0%)` for every dish count `1..12`.
 */
function assignTableSlots(dishes: Dish[]): { placed: PlacedTableSlot[]; overflow: number } {
  const slice = dishes.slice(0, 12);
  const n = slice.length;
  const placed: PlacedTableSlot[] = [];

  if (n === 1) {
    placed.push({
      dish: slice[0]!,
      leftPct: LINEN_CENTER_X,
      topPct: LINEN_CENTER_Y,
      sizeClass: 'h-24 w-24 sm:h-32 sm:w-32',
    });
    return { placed, overflow: 0 };
  }

  if (n === 2) {
    const r = 21.5;
    slice.forEach((dish, idx) => {
      const deg = idx === 0 ? 180 : 0;
      const rad = (deg * Math.PI) / 180;
      placed.push({
        dish,
        leftPct: LINEN_CENTER_X + r * Math.cos(rad),
        topPct: LINEN_CENTER_Y + r * Math.sin(rad),
        sizeClass: 'h-20 w-20 sm:h-28 sm:w-28',
      });
    });
    return { placed, overflow: 0 };
  }

  if (n <= 8) {
    const outerR = n <= 4 ? 24.5 : n <= 6 ? 26.5 : 27.5;
    const sizeClass = n <= 5 ? 'h-18 w-18 sm:h-24 sm:w-24' : 'h-16 w-16 sm:h-[5.25rem] sm:w-[5.25rem]';
    slice.forEach((dish, idx) => {
      const deg = -90 + (idx * 360) / n;
      const rad = (deg * Math.PI) / 180;
      placed.push({
        dish,
        leftPct: LINEN_CENTER_X + outerR * Math.cos(rad),
        topPct: LINEN_CENTER_Y + outerR * Math.sin(rad),
        sizeClass,
      });
    });
    return { placed, overflow: 0 };
  }

  // n = 9..12: 8 symmetric outer plates + centered inner cluster (1..4)
  const outerR = 28.5;
  slice.slice(0, 8).forEach((dish, idx) => {
    const deg = -90 + idx * 45;
    const rad = (deg * Math.PI) / 180;
    placed.push({
      dish,
      leftPct: LINEN_CENTER_X + outerR * Math.cos(rad),
      topPct: LINEN_CENTER_Y + outerR * Math.sin(rad),
      sizeClass: 'h-16 w-16 sm:h-[5.25rem] sm:w-[5.25rem]',
    });
  });

  const innerDishes = slice.slice(8);
  const m = innerDishes.length;
  if (m === 1) {
    placed.push({
      dish: innerDishes[0]!,
      leftPct: LINEN_CENTER_X,
      topPct: LINEN_CENTER_Y,
      sizeClass: 'h-14 w-14 sm:h-[4.5rem] sm:w-[4.5rem]',
    });
  } else {
    const innerR = m === 2 ? 10.5 : 11.2;
    const startDeg = m === 2 ? 180 : m === 3 ? -90 : -45;
    innerDishes.forEach((dish, idx) => {
      const deg = startDeg + (idx * 360) / m;
      const rad = (deg * Math.PI) / 180;
      placed.push({
        dish,
        leftPct: LINEN_CENTER_X + innerR * Math.cos(rad),
        topPct: LINEN_CENTER_Y + innerR * Math.sin(rad),
        sizeClass: 'h-14 w-14 sm:h-[4.25rem] sm:w-[4.25rem]',
      });
    });
  }

  return {
    placed,
    overflow: Math.max(0, dishes.length - 12),
  };
}

export function BuildTableSection() {
  const [activeTab, setActiveTab] = useState<TabKey>('signature-pasta');
  const [vegOnly, setVegOnly] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [isSectionInView, setIsSectionInView] = useState(false);
  const mobileSheetBtnRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotion();

  const items = usePreorderStore((s) => s.items);
  const addItem = usePreorderStore((s) => s.addItem);
  const increment = usePreorderStore((s) => s.increment);
  const decrement = usePreorderStore((s) => s.decrement);
  const removeItem = usePreorderStore((s) => s.removeItem);
  const clear = usePreorderStore((s) => s.clear);

  useEffect(() => {
    const el = document.getElementById('build-table');
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setIsSectionInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const tabDishes = useMemo(() => {
    let base: Dish[];
    if (activeTab === 'risotto-sides') {
      base = getDishesByCategory(['risotto', 'sides']);
    } else if (activeTab === 'signature-pasta') {
      base = getDishesByCategory(['signature-pasta', 'handmade-pasta']);
    } else {
      base = getDishesByCategory(activeTab);
    }
    return vegOnly ? base.filter((d) => d.vegetarian) : base;
  }, [activeTab, vegOnly]);

  const lines = useMemo(() => getPreorderLines(items), [items]);
  const totalINR = useMemo(() => calcPreorderTotal(items), [items]);
  const totalItemsCount = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity, 0),
    [lines],
  );

  // Contextual pairing suggestion (e.g., suggest a cooler or dolce if missing from table)
  const pairingSuggestion = useMemo(() => {
    if (lines.length === 0) return null;
    const hasDrink = lines.some((l) => l.dish.category === 'beverages');
    if (!hasDrink) {
      return getDrinkDishes()[0] ?? null;
    }
    const hasDolce = lines.some((l) => l.dish.category === 'dolci');
    if (!hasDolce) {
      return getDessertDishes()[0] ?? null;
    }
    return null;
  }, [lines]);

  const { placed, overflow } = useMemo(
    () => assignTableSlots(lines.map((l) => l.dish)),
    [lines],
  );

  const jumpToReservations = () => {
    setMobileSheetOpen(false);
    document.getElementById('reservations')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const renderSummaryBody = () => (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-gold-subtle)] pb-3">
        <div>
          <h3 className="font-serif text-2xl text-espresso">Your pre-order wishlist</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-on-light-muted)]">
            This is a request to help us prepare. Nothing is charged or ordered.
          </p>
        </div>
        {lines.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-sm px-2.5 text-xs font-medium text-tomato hover:bg-tomato/10 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear all
          </button>
        )}
      </div>

      {lines.length === 0 ? (
        <div className="rounded-sm border border-dashed border-[var(--border-gold-strong)] bg-cream/35 p-5 text-center">
          <UtensilsCrossed className="mx-auto h-6 w-6 text-[var(--text-gold-on-light)]" aria-hidden="true" />
          <p className="mt-2 text-sm text-[var(--text-on-light-muted)]">
            Your table is empty. Add pasta, antipasti, or dolci from the menu to compose your table.
          </p>
        </div>
      ) : (
        <ul className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
          {lines.map(({ dish, quantity, lineTotalINR }) => (
            <li
              key={dish.id}
              className="flex items-center justify-between gap-3 border-b border-[var(--border-dark-subtle)] pb-2 text-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-espresso">{dish.name}</p>
                <p className="text-xs text-[var(--text-on-light-muted)]">
                  {quantity} × {formatINR(dish.priceINR)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-base font-medium text-espresso tabular-nums">
                  {formatINR(lineTotalINR)}
                </span>
                <button
                  type="button"
                  onClick={() => removeItem(dish.id)}
                  aria-label={`Remove ${dish.name} from wishlist`}
                  className="flex h-8 w-8 items-center justify-center rounded-sm text-[var(--text-on-light-muted)] hover:bg-cream hover:text-[var(--text-accent-on-light)] cursor-pointer"
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pairingSuggestion && (
        <div className="flex items-center justify-between gap-3 rounded-sm border border-[var(--border-gold-strong)] bg-ivory/80 px-3.5 py-2.5 text-xs">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1 uppercase tracking-[0.12em] text-[var(--text-gold-on-light)]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Suggested Pairing
            </p>
            <p className="truncate font-medium text-espresso">
              {pairingSuggestion.name} ({formatINR(pairingSuggestion.priceINR)})
            </p>
          </div>
          <button
            type="button"
            onClick={() => addItem(pairingSuggestion.id, 1)}
            className="min-h-[36px] shrink-0 rounded-sm border border-[var(--text-accent-on-light)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-accent-on-light)] hover:bg-tomato hover:text-[var(--text-on-tomato)] cursor-pointer"
          >
            + Pair
          </button>
        </div>
      )}

      <div className="space-y-1 border-t border-[var(--border-gold-strong)] pt-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-sans uppercase tracking-[0.16em] text-[var(--text-on-light-muted)]">
            Estimated Wishlist Total
          </span>
          <span className="font-serif text-2xl font-medium text-espresso tabular-nums" data-testid="preorder-total">
            {formatINR(totalINR)}
          </span>
        </div>
        <p className="text-[11px] text-[var(--text-on-light-muted)]">
          ₹0 online booking or platform fee · Statutory GST applies on your in-dining bill.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Button
          variant="primary"
          disabled={lines.length === 0}
          title={
            lines.length === 0
              ? 'Select at least one dish to attach a pre-order wishlist'
              : 'Continue to reservation with this wishlist'
          }
          onClick={jumpToReservations}
          className="w-full"
        >
          Continue to reservation
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>

        {lines.length === 0 && (
          <p className="text-center text-xs text-[var(--text-on-light-muted)]">
            Add a dish to attach a pre-order, or{' '}
            <a
              href="#reservations"
              onClick={() => setMobileSheetOpen(false)}
              className="font-medium text-[var(--text-accent-on-light)] underline underline-offset-4"
            >
              Reserve without pre-order
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );

  return (
    <SectionShell id="build-table" tone="ivory" ariaLabelledBy="build-table-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[var(--border-gold-subtle)] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-script-accent text-[var(--text-gold-on-light)]">
              La Tua Tavola
            </p>
            <h2 id="build-table-heading" className="mt-1 font-serif text-h2 text-espresso">
              Build Your Own Pasta Table
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--text-on-light-muted)]">
            Compose your evening table dish by dish. Your selections appear on the linen table and
            attach seamlessly to your reservation request.
          </p>
        </div>

        {/* Category Tabs + Vegetarian Toggle */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-gold-subtle)] pb-4">
          <div role="tablist" aria-label="Menu categories" className="flex flex-wrap gap-2">
            {TABS.map((tab, idx) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      setActiveTab(TABS[(idx + 1) % TABS.length]!.key);
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      setActiveTab(TABS[(idx - 1 + TABS.length) % TABS.length]!.key);
                    }
                  }}
                  className={[
                    'min-h-[44px] rounded-sm border px-4 py-2 text-xs font-sans uppercase tracking-[0.14em] transition-colors cursor-pointer',
                    active
                      ? 'border-wine bg-wine text-ivory'
                      : 'border-[var(--border-gold-subtle)] bg-cream/45 text-espresso hover:bg-cream',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={vegOnly}
            onClick={() => setVegOnly((prev) => !prev)}
            className={[
              'inline-flex min-h-[44px] items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-sans uppercase tracking-[0.12em] transition-colors cursor-pointer',
              vegOnly
                ? 'border-olive bg-olive text-ivory'
                : 'border-[var(--border-gold-subtle)] bg-ivory text-espresso hover:bg-cream',
            ].join(' ')}
          >
            <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
            Veg Only
          </button>
        </div>

        {/* Main 2-column layout */}
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:items-start">
          {/* Left: Dish list */}
          <div className="space-y-4">
            {tabDishes.map((dish) => {
              const qty = items[dish.id] ?? 0;
              return (
                <article
                  key={dish.id}
                  className="flex flex-col gap-4 rounded-sm border border-[var(--border-gold-subtle)] bg-cream/30 p-4 transition-shadow duration-300 hover:shadow-warm sm:flex-row sm:items-center"
                >
                  <div className="h-24 w-full shrink-0 overflow-hidden rounded-sm bg-espresso/10 sm:w-28">
                    <ResponsiveImage
                      imageRef={dish.image}
                      alt={dish.name}
                      sizes="160px"
                      className="h-full w-full"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-serif text-xl font-medium text-espresso">
                        {dish.name}
                      </h3>
                      <VegMark vegetarian={dish.vegetarian} surface="light" />
                    </div>
                    <p className="mt-1 text-sm text-[var(--text-on-light-muted)]">
                      {dish.description}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <PriceTag priceINR={dish.priceINR} className="text-xl text-espresso" />
                    {qty === 0 ? (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => addItem(dish.id, 1)}
                        aria-label={`Add ${dish.name} to table`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add
                      </Button>
                    ) : (
                      <Stepper
                        value={qty}
                        min={0}
                        max={99}
                        onIncrement={() => increment(dish.id)}
                        onDecrement={() => decrement(dish.id)}
                        label={`${dish.name} quantity`}
                        surface="light"
                      />
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right: Larger, Symmetrically Aligned Round Visual Table + Desktop Summary */}
          <div className="space-y-6 lg:sticky lg:top-24">
            <div
              className="relative mx-auto aspect-square w-full max-w-[520px] rounded-full border-2 border-[var(--border-gold-strong)] bg-espresso shadow-warm overflow-hidden"
              aria-label={`Visual pasta table displaying ${placed.length} selected dish plates`}
            >
              <ResponsiveImage
                imageRef="hero-table-surface"
                alt=""
                decorative
                sizes="520px"
                className="h-full w-full rounded-full"
                imgClassName="h-full w-full rounded-full object-cover scale-105"
              />
              {/* Centered linen placemat ring & subtle gold hairline alignment guides */}
              <div
                aria-hidden="true"
                style={{ left: `${LINEN_CENTER_X}%`, top: `${LINEN_CENTER_Y}%`, width: '76%', height: '76%' }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/45"
              />
              <div
                aria-hidden="true"
                style={{ left: `${LINEN_CENTER_X}%`, top: `${LINEN_CENTER_Y}%`, width: '73%', height: '73%' }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/20"
              />

              {placed.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-10 text-center">
                  <div className="rounded-full border border-[var(--border-gold-strong)] bg-espresso/90 px-6 py-3.5 text-ivory shadow-plate">
                    <p className="font-serif text-base italic text-cream">
                      Select dishes to set your table
                    </p>
                  </div>
                </div>
              )}

              <AnimatePresence>
                {placed.map(({ dish, leftPct, topPct, sizeClass }) => {
                  const qty = items[dish.id] ?? 1;
                  const badge = qty > 9 ? '9+' : String(qty);
                  const hasOverheadPlate = Boolean(dish.topDownImage?.endsWith('-topdown'));

                  return (
                    <div
                      key={dish.id}
                      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <motion.div
                        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.65 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                        transition={{ duration: reducedMotion ? 0 : 0.4, ease: ATELIER_EASE }}
                      >
                        <button
                          type="button"
                          onClick={() => decrement(dish.id)}
                          title={`${dish.name} (${qty}) — click to remove one`}
                          aria-label={`${dish.name}, quantity ${qty}. Click to decrease.`}
                          className={[
                            'relative rounded-full shadow-plate cursor-pointer',
                            hasOverheadPlate
                              ? 'ring-1 ring-gold/65'
                              : 'border-[3.5px] border-cream bg-ivory p-0.5 ring-1 ring-gold/70',
                            sizeClass,
                          ].join(' ')}
                        >
                          <ResponsiveImage
                            imageRef={dish.topDownImage ?? dish.image}
                            alt={dish.name}
                            sizes="110px"
                            className="h-full w-full rounded-full"
                            imgClassName="h-full w-full rounded-full object-cover"
                          />
                          <span className="absolute -right-1 -top-1 flex h-6 min-w-[24px] items-center justify-center rounded-full border border-ivory bg-tomato px-1.5 text-[11px] font-bold text-[var(--text-on-tomato)] tabular-nums shadow-warm">
                            {badge}
                          </span>
                        </button>
                      </motion.div>
                    </div>
                  );
                })}
              </AnimatePresence>

              {overflow > 0 && (
                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full border border-gold bg-espresso/95 px-3.5 py-1 text-xs font-medium text-ivory shadow-plate">
                  +{overflow} more
                </div>
              )}
            </div>

            <div className="hidden rounded-sm border border-[var(--border-gold-subtle)] bg-cream/35 p-6 shadow-warm md:block">
              {renderSummaryBody()}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky mini-bar (shown while browsing Build Your Table) + expandable Bottom Sheet */}
      {(isSectionInView || mobileSheetOpen) && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-gold-strong)] bg-espresso px-4 py-3 text-ivory shadow-warm md:hidden">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-gold">
                Your Wishlist · {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'}
              </p>
              <p className="font-serif text-xl text-ivory tabular-nums">{formatINR(totalINR)}</p>
            </div>
            <Button
              ref={mobileSheetBtnRef}
              size="sm"
              variant="primary"
              onClick={() => setMobileSheetOpen(true)}
              aria-expanded={mobileSheetOpen}
            >
              View Table
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      <Sheet
        open={mobileSheetOpen}
        onClose={() => setMobileSheetOpen(false)}
        title="Table Summary"
        triggerRef={mobileSheetBtnRef}
      >
        {renderSummaryBody()}
      </Sheet>
    </SectionShell>
  );
}
