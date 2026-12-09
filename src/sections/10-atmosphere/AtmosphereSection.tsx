import { useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { SectionShell } from '@/components/layout/SectionShell';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { useReducedMotion } from '@/lib/motion';
import { getAtmosphereMoments } from '@/lib/selectors';
import { useReservationStore } from '@/state/reservation.store';

export function AtmosphereSection() {
  const moments = useMemo(() => getAtmosphereMoments(), []);
  const selectSeating = useReservationStore((s) => s.selectSeating);
  const reducedMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<string | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0 });

  const handleReserveMood = (seatingId: (typeof moments)[number]['seatingId']) => {
    selectSeating(seatingId);
    document.getElementById('reservations')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <SectionShell id="atmosphere" tone="cream" ariaLabelledBy="atmosphere-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-[var(--border-gold-subtle)] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-script-accent text-[var(--text-gold-on-light)]">
              L’Atmosfera
            </p>
            <h2 id="atmosphere-heading" className="mt-1 font-serif text-h2 text-espresso">
              The Pastalicious Experience
            </h2>
          </div>
          <div className="flex flex-col gap-4 md:items-end">
            <p className="max-w-md text-sm leading-relaxed text-[var(--text-on-light-muted)]">
              Every corner of the dining room holds a different tempo. Drag, scroll, or use the
              arrows to reserve the mood that suits your evening.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => trackRef.current?.scrollBy({ left: -380, behavior: 'smooth' })}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') trackRef.current?.scrollBy({ left: 380, behavior: 'smooth' });
                }}
                aria-label="Previous dining room moment"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-gold-strong)] text-espresso transition-colors hover:bg-ivory cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => trackRef.current?.scrollBy({ left: 380, behavior: 'smooth' })}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') trackRef.current?.scrollBy({ left: -380, behavior: 'smooth' });
                }}
                aria-label="Next dining room moment"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-gold-strong)] text-espresso transition-colors hover:bg-ivory cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        role="region"
        aria-label="Pastalicious dining room atmosphere moments"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button, a')) return;
          const el = trackRef.current;
          if (!el) return;
          dragRef.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft };
          el.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const el = trackRef.current;
          if (!dragRef.current.active || !el) return;
          el.scrollLeft = dragRef.current.scrollLeft - (e.clientX - dragRef.current.startX);
        }}
        onPointerUp={(e) => {
          const el = trackRef.current;
          dragRef.current.active = false;
          if (el && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
        }}
        className="mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 sm:px-6 lg:px-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] pb-4 scrollbar-none cursor-grab active:cursor-grabbing"
      >
        {moments.map((moment) => {
          const expanded = activeId === moment.id;
          return (
            <article
              key={moment.id}
              className="group relative flex w-[80vw] max-w-[380px] shrink-0 snap-start flex-col overflow-hidden rounded-sm border border-[var(--border-gold-subtle)] bg-ivory shadow-warm"
            >
              <div
                role="button"
                tabIndex={0}
                aria-expanded={expanded}
                onClick={() => setActiveId((prev) => (prev === moment.id ? null : moment.id))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveId((prev) => (prev === moment.id ? null : moment.id));
                  }
                }}
                className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer"
              >
                <ResponsiveImage
                  imageRef={moment.imageRef}
                  alt={moment.title}
                  sizes="(max-width: 768px) 80vw, 380px"
                  className="h-full w-full"
                  imgClassName="h-full w-full object-cover transition-transform duration-700 ease-atelier md:group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/85 via-transparent to-transparent"
                />
                <p className="absolute bottom-3 left-4 font-script-accent text-cream">
                  {moment.italianTag}
                </p>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="font-serif text-2xl text-espresso">{moment.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-on-light-muted)]">
                    {moment.description}
                  </p>
                  <p
                    className={[
                      'mt-3 border-l-2 border-gold pl-3 text-xs italic text-[var(--text-gold-on-light)] transition-opacity duration-300',
                      expanded ? 'opacity-100' : 'opacity-80 md:opacity-0 md:group-hover:opacity-100',
                    ].join(' ')}
                  >
                    {moment.moodNote}
                  </p>
                </div>

                <div className="mt-5 border-t border-[var(--border-gold-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() => handleReserveMood(moment.seatingId)}
                    className="inline-flex min-h-[44px] items-center gap-2 text-xs font-sans font-medium uppercase tracking-[0.14em] text-[var(--text-accent-on-light)] hover:underline underline-offset-4 cursor-pointer"
                  >
                    Reserve this mood
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </SectionShell>
  );
}
