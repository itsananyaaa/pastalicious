import { useMemo, useRef } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { SectionShell } from '@/components/layout/SectionShell';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { PriceTag } from '@/components/ui/PriceTag';
import { getDrinkDishes } from '@/lib/selectors';
import { usePreorderStore } from '@/state/preorder.store';

export function DrinksSection() {
  const drinks = useMemo(() => getDrinkDishes(), []);
  const items = usePreorderStore((s) => s.items);
  const addItem = usePreorderStore((s) => s.addItem);

  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0 });

  const scrollByCard = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const el = trackRef.current;
    if (!el) return;
    dragRef.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft };
    el.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!dragRef.current.active || !el) return;
    const delta = e.clientX - dragRef.current.startX;
    el.scrollLeft = dragRef.current.scrollLeft - delta;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    dragRef.current.active = false;
    if (el && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <SectionShell id="drinks" tone="ivory" ariaLabelledBy="drinks-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-[var(--border-gold-subtle)] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-script-accent text-[var(--text-gold-on-light)]">
              Senza Alcol &amp; Caffè
            </p>
            <h2 id="drinks-heading" className="mt-1 font-serif text-h2 text-espresso">
              The Drinks Collection
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Pill tone="light">100% Non-Alcoholic &amp; Zero-Proof</Pill>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') scrollByCard(1);
                }}
                aria-label="Previous beverage"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-gold-strong)] text-espresso transition-colors hover:bg-cream cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') scrollByCard(-1);
                }}
                aria-label="Next beverage"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-gold-strong)] text-espresso transition-colors hover:bg-cream cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal scroll-snap carousel with peek of next card */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="region"
        aria-label="Non-alcoholic beverages carousel"
        className="mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 sm:px-6 lg:px-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] pb-4 scrollbar-none cursor-grab active:cursor-grabbing"
      >
        {drinks.map((drink) => {
          const count = items[drink.id] ?? 0;
          return (
            <article
              key={drink.id}
              className="flex w-[76vw] max-w-[310px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-sm border border-[var(--border-gold-subtle)] bg-cream/40 shadow-warm"
            >
              <div>
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-espresso/10">
                  <ResponsiveImage
                    imageRef={drink.image}
                    alt={drink.name}
                    sizes="(max-width: 768px) 76vw, 310px"
                    className="h-full w-full"
                  />
                  {drink.badge && (
                    <span className="absolute left-3 top-3 rounded-full border border-gold bg-espresso/90 px-2.5 py-0.5 text-[11px] uppercase tracking-[0.12em] text-ivory">
                      {drink.badge}
                    </span>
                  )}
                </div>
                <div className="p-5">
                  {drink.italianTag && (
                    <p className="text-xs font-sans uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
                      {drink.italianTag}
                    </p>
                  )}
                  <h3 className="mt-1 font-serif text-2xl text-espresso">{drink.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-on-light-muted)]">
                    {drink.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-gold-subtle)] px-5 py-4">
                <PriceTag priceINR={drink.priceINR} className="text-xl text-espresso" />
                <Button
                  size="sm"
                  variant={count > 0 ? 'secondary' : 'primary'}
                  onClick={() => addItem(drink.id, 1)}
                >
                  {count > 0 ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Added ({count})
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add
                    </>
                  )}
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </SectionShell>
  );
}
