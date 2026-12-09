import { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { SectionShell } from '@/components/layout/SectionShell';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { Button } from '@/components/ui/Button';
import { PriceTag } from '@/components/ui/PriceTag';
import { getDessertDishes } from '@/lib/selectors';
import { usePreorderStore } from '@/state/preorder.store';

export function DessertRoomSection() {
  const desserts = useMemo(() => getDessertDishes(), []);
  const items = usePreorderStore((s) => s.items);
  const addItem = usePreorderStore((s) => s.addItem);
  const [revealedId, setRevealedId] = useState<string | null>(null);

  const feature = desserts[0];
  const supportingTop = desserts.slice(1, 5);
  const supportingMore = desserts.slice(5);

  return (
    <SectionShell id="dessert-room" tone="dessert" ariaLabelledBy="dessert-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-[var(--border-gold-subtle)] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-script-accent text-cream">La Sala dei Dolci</p>
            <h2 id="dessert-heading" className="mt-1 font-serif text-h2 text-ivory">
              The Dessert <span className="italic text-cream">Room</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-cream">
            Whispers of espresso, toasted Bronte pistachios, and warm dark chocolate. Hover or tap
            a dolce to reveal its pairing note.
          </p>
        </div>

        {/* Asymmetric editorial grid: 1 oversized feature + 4 staggered supporting cards */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-start">
          {feature && (
            <article className="group lg:col-span-6">
              <div
                onClick={() =>
                  setRevealedId((prev) => (prev === feature.id ? null : feature.id))
                }
                role="button"
                tabIndex={0}
                aria-expanded={revealedId === feature.id}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setRevealedId((prev) => (prev === feature.id ? null : feature.id));
                  }
                }}
                className="relative overflow-hidden rounded-sm border border-[var(--border-gold-strong)] bg-espresso shadow-warm transition-transform duration-500 ease-atelier md:group-hover:-translate-y-2 cursor-pointer"
              >
                <div className="aspect-[4/5] w-full overflow-hidden">
                  <ResponsiveImage
                    imageRef={feature.image}
                    alt={feature.name}
                    sizes="(max-width: 1024px) 92vw, 560px"
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover transition-transform duration-700 ease-atelier md:group-hover:scale-[1.04]"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/95 via-espresso/30 to-transparent"
                />
                <span className="absolute left-5 top-5 font-serif text-4xl text-gold tabular-nums">
                  01
                </span>

                {/* Pairing note revealed on hover or tap */}
                <div
                  className={[
                    'absolute inset-x-0 bottom-0 p-6 transition-opacity duration-500',
                    revealedId === feature.id
                      ? 'opacity-100'
                      : 'opacity-0 md:group-hover:opacity-100',
                  ].join(' ')}
                >
                  {feature.pairingNote && (
                    <p className="rounded-sm border border-[var(--border-gold-strong)] bg-espresso/95 px-4 py-2.5 text-xs italic text-cream">
                      {feature.pairingNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-gold-subtle)] pb-5">
                <div>
                  <p className="font-script-accent text-gold">{feature.name}</p>
                  <p className="mt-1 max-w-md text-sm text-cream">{feature.description}</p>
                </div>
                <div className="flex items-center gap-4">
                  <PriceTag priceINR={feature.priceINR} className="text-2xl text-ivory" />
                  <Button
                    size="sm"
                    variant={(items[feature.id] ?? 0) > 0 ? 'secondary' : 'primary'}
                    onClick={() => addItem(feature.id, 1)}
                  >
                    {(items[feature.id] ?? 0) > 0 ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Added ({items[feature.id]})
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </article>
          )}

          {/* 4 Staggered Supporting Desserts */}
          <div className="grid gap-8 sm:grid-cols-2 lg:col-span-6">
            {supportingTop.map((dish, idx) => {
              const count = items[dish.id] ?? 0;
              const isOffset = idx % 2 === 1;
              const isOpen = revealedId === dish.id;
              return (
                <article
                  key={dish.id}
                  className={['group', isOffset ? 'sm:mt-10' : ''].join(' ')}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() => setRevealedId((prev) => (prev === dish.id ? null : dish.id))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setRevealedId((prev) => (prev === dish.id ? null : dish.id));
                      }
                    }}
                    className="relative overflow-hidden rounded-sm border border-[var(--border-gold-subtle)] bg-espresso shadow-warm transition-transform duration-500 ease-atelier md:group-hover:-translate-y-2 cursor-pointer"
                  >
                    <div className="aspect-[4/5] w-full overflow-hidden">
                      <ResponsiveImage
                        imageRef={dish.image}
                        alt={dish.name}
                        sizes="(max-width: 768px) 90vw, 280px"
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover transition-transform duration-700 ease-atelier md:group-hover:scale-[1.04]"
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/90 via-transparent to-transparent"
                    />
                    <span className="absolute left-4 top-3 font-serif text-2xl text-gold tabular-nums">
                      {String(idx + 2).padStart(2, '0')}
                    </span>

                    {dish.pairingNote && (
                      <div
                        className={[
                          'absolute inset-x-0 bottom-0 p-3.5 transition-opacity duration-500',
                          isOpen ? 'opacity-100' : 'opacity-0 md:group-hover:opacity-100',
                        ].join(' ')}
                      >
                        <p className="rounded-sm border border-[var(--border-gold-strong)] bg-espresso/95 px-3 py-2 text-xs italic text-cream">
                          {dish.pairingNote}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <h3 className="font-serif text-2xl italic text-ivory">{dish.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-cream/90">
                      {dish.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <PriceTag priceINR={dish.priceINR} className="text-xl text-ivory" />
                      <Button
                        size="sm"
                        variant={count > 0 ? 'secondary' : 'primary'}
                        onClick={() => addItem(dish.id, 1)}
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
                  </div>
                </article>
              );
            })}
          </div>

          {supportingMore.length > 0 && (
            <div className="mt-4 grid gap-8 border-t border-[var(--border-gold-subtle)] pt-10 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
              {supportingMore.map((dish, idx) => {
                const count = items[dish.id] ?? 0;
                const isOpen = revealedId === dish.id;
                return (
                  <article key={dish.id} className="group">
                    <div
                      role="button"
                      tabIndex={0}
                      aria-expanded={isOpen}
                      onClick={() => setRevealedId((prev) => (prev === dish.id ? null : dish.id))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setRevealedId((prev) => (prev === dish.id ? null : dish.id));
                        }
                      }}
                      className="relative cursor-pointer overflow-hidden rounded-sm border border-[var(--border-gold-subtle)] bg-espresso shadow-warm transition-transform duration-500 ease-atelier md:group-hover:-translate-y-2"
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden">
                        <ResponsiveImage
                          imageRef={dish.image}
                          alt={dish.name}
                          sizes="(max-width: 768px) 90vw, 280px"
                          className="h-full w-full"
                          imgClassName="h-full w-full object-cover transition-transform duration-700 ease-atelier md:group-hover:scale-[1.04]"
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/90 via-transparent to-transparent"
                      />
                      <span className="absolute left-4 top-3 font-serif text-2xl text-gold tabular-nums">
                        {String(idx + 6).padStart(2, '0')}
                      </span>

                      {dish.pairingNote && (
                        <div
                          className={[
                            'absolute inset-x-0 bottom-0 p-3.5 transition-opacity duration-500',
                            isOpen ? 'opacity-100' : 'opacity-0 md:group-hover:opacity-100',
                          ].join(' ')}
                        >
                          <p className="rounded-sm border border-[var(--border-gold-strong)] bg-espresso/95 px-3 py-2 text-xs italic text-cream">
                            {dish.pairingNote}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4">
                      <h3 className="font-serif text-2xl italic text-ivory">{dish.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-cream/90">
                        {dish.description}
                      </p>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <PriceTag priceINR={dish.priceINR} className="text-xl text-ivory" />
                        <Button
                          size="sm"
                          variant={count > 0 ? 'secondary' : 'primary'}
                          onClick={() => addItem(dish.id, 1)}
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
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </SectionShell>
  );
}
