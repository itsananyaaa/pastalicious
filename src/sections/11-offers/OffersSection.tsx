import { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { SectionShell } from '@/components/layout/SectionShell';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { useReducedMotion } from '@/lib/motion';
import { getActiveOffers } from '@/lib/selectors';
import { useReservationStore } from '@/state/reservation.store';

export function OffersSection() {
  const offers = useMemo(() => getActiveOffers(), []);
  const selectOffer = useReservationStore((s) => s.selectOffer);
  const selectedOfferId = useReservationStore((s) => s.selectedOfferId);
  const reducedMotion = useReducedMotion();

  const handleRequestOffer = (offer: (typeof offers)[number]) => {
    selectOffer(offer.id, offer.suggestedSeating);
    document.getElementById('reservations')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <SectionShell id="offers" tone="wine" ariaLabelledBy="offers-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-[var(--border-gold-subtle)] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-script-accent text-gold">Momenti Speciali</p>
            <h2 id="offers-heading" className="mt-1 font-serif text-h2 text-ivory">
              Special Experiences &amp; Offers
            </h2>
          </div>

          {import.meta.env.DEV && (
            <Pill tone="accent">Sample offer — configure before launch</Pill>
          )}
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer, idx) => {
            const isSelected = selectedOfferId === offer.id;
            return (
              <article
                key={offer.id}
                className={[
                  'flex flex-col justify-between overflow-hidden rounded-sm border bg-espresso/90 shadow-warm transition-colors',
                  isSelected
                    ? 'border-gold ring-1 ring-gold'
                    : 'border-[var(--border-gold-subtle)]',
                ].join(' ')}
              >
                <div>
                  <div className="relative aspect-[3/2] w-full overflow-hidden">
                    <ResponsiveImage
                      imageRef={offer.imageRef}
                      alt={offer.title}
                      sizes="(max-width: 768px) 92vw, 380px"
                      className="h-full w-full"
                    />
                    <span className="absolute left-4 top-3 font-serif text-2xl text-gold tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="p-6">
                    <p className="font-script-accent text-gold">{offer.italianSubtitle}</p>
                    <h3 className="mt-1 font-serif text-2xl text-ivory">{offer.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-cream">{offer.summary}</p>

                    <div className="mt-4 space-y-1 border-t border-[var(--border-gold-subtle)] pt-3 text-xs text-cream/85">
                      <p>
                        {offer.priceLabel ?? 'Details on request'}
                        {offer.validity?.from || offer.validity?.to
                          ? ` · ${offer.validity.from ?? ''} – ${offer.validity.to ?? ''}`
                          : ''}
                      </p>
                      {offer.terms && <p className="italic text-cream/70">{offer.terms}</p>}
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <Button
                    variant={isSelected ? 'secondary' : 'primary'}
                    onClick={() => handleRequestOffer(offer)}
                    className="w-full"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {isSelected ? 'Experience Selected' : 'Request this experience'}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </SectionShell>
  );
}
