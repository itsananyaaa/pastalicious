import { useMemo, useState } from 'react';
import { SectionShell } from '@/components/layout/SectionShell';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { getGalleryStrips } from '@/lib/selectors';

export function ExperienceGallerySection() {
  const strips = useMemo(() => getGalleryStrips(), []);
  const [activeId, setActiveId] = useState<string>(strips[0]?.id ?? '');

  return (
    <SectionShell
      id="experience-gallery"
      tone="cream"
      ariaLabelledBy="gallery-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-[var(--border-gold-subtle)] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-script-accent text-[var(--text-gold-on-light)]">
              L’Esperienza
            </p>
            <h2 id="gallery-heading" className="mt-1 font-serif text-h2 text-espresso">
              The Pasta Experience Gallery
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--text-on-light-muted)]">
            Eight chapters of texture, candlelight, and unhurried craft. Hover, focus, or tap any
            strip to step closer.
          </p>
        </div>

        {/* Desktop: 8 expanding horizontal strips */}
        <div
          className="mt-10 hidden h-[490px] gap-2.5 md:flex"
          role="region"
          aria-label="Pastalicious experience gallery strips"
        >
          {strips.map((strip) => {
            const expanded = activeId === strip.id;
            return (
              <button
                key={strip.id}
                type="button"
                aria-expanded={expanded}
                onMouseEnter={() => setActiveId(strip.id)}
                onFocus={() => setActiveId(strip.id)}
                onClick={() => setActiveId(strip.id)}
                className={[
                  'group relative overflow-hidden rounded-sm border border-[var(--border-gold-subtle)] text-left',
                  'transition-[flex-grow] duration-700 ease-atelier cursor-pointer focus-visible:ring-2 focus-visible:ring-gold',
                  expanded ? 'flex-[3.4]' : 'flex-[0.85]',
                ].join(' ')}
              >
                <ResponsiveImage
                  imageRef={strip.imageRef}
                  alt={strip.title}
                  sizes="(max-width: 1200px) 45vw, 520px"
                  className="h-full w-full"
                  imgClassName={[
                    'h-full w-full object-cover transition-transform duration-700 ease-atelier',
                    expanded ? 'scale-100' : 'scale-105 brightness-75',
                  ].join(' ')}
                />

                <div
                  aria-hidden="true"
                  className={[
                    'pointer-events-none absolute inset-0 transition-opacity duration-500',
                    expanded
                      ? 'bg-gradient-to-t from-espresso/95 via-espresso/60 to-transparent opacity-100'
                      : 'bg-espresso/55 opacity-90',
                  ].join(' ')}
                />

                {/* Collapsed vertical label */}
                <div
                  className={[
                    'absolute inset-x-0 bottom-5 flex flex-col items-center gap-2 px-2 transition-opacity duration-300',
                    expanded ? 'opacity-0 pointer-events-none' : 'opacity-100',
                  ].join(' ')}
                >
                  <span className="font-serif text-lg text-gold tabular-nums">
                    {strip.numeral}
                  </span>
                  <span className="font-sans text-[11px] uppercase tracking-[0.2em] text-ivory [writing-mode:vertical-rl] rotate-180">
                    {strip.title}
                  </span>
                </div>

                {/* Expanded editorial overlay */}
                <div
                  className={[
                    'absolute inset-x-0 bottom-0 p-6 transition-all duration-500 ease-atelier',
                    expanded
                      ? 'translate-y-0 opacity-100'
                      : 'translate-y-4 opacity-0 pointer-events-none',
                  ].join(' ')}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-serif text-2xl text-gold tabular-nums">
                      {strip.numeral}
                    </span>
                    <span className="h-px w-8 bg-gold/60" />
                    <span className="font-script-accent text-cream">{strip.italianTag}</span>
                  </div>
                  <h3 className="mt-1 font-serif text-h3 text-ivory">{strip.title}</h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-cream">
                    {strip.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Mobile: Single-open vertical accordion with grid-row animation */}
        <div className="mt-8 flex flex-col gap-3 md:hidden">
          {strips.map((strip) => {
            const expanded = activeId === strip.id;
            return (
              <div
                key={strip.id}
                className="overflow-hidden rounded-sm border border-[var(--border-gold-subtle)] bg-ivory"
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setActiveId(strip.id)}
                  className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <span className="font-serif text-xl text-[var(--text-gold-on-light)] tabular-nums">
                      {strip.numeral}
                    </span>
                    <span className="font-serif text-xl text-espresso">{strip.title}</span>
                  </span>
                  <span className="text-xs uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
                    {expanded ? '−' : '+'}
                  </span>
                </button>

                <div
                  className={[
                    'grid transition-[grid-template-rows] duration-500 ease-atelier',
                    expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                  ].join(' ')}
                >
                  <div className="overflow-hidden">
                    <div className="px-4 pb-4">
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm">
                        <ResponsiveImage
                          imageRef={strip.imageRef}
                          alt={strip.title}
                          sizes="92vw"
                          className="h-full w-full"
                        />
                      </div>
                      <p className="mt-3 font-script-accent text-[var(--text-gold-on-light)]">
                        {strip.italianTag}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--text-on-light-muted)]">
                        {strip.description}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SectionShell>
  );
}
