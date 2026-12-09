import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { useReducedMotion } from '@/lib/motion';
import { getKitchenSteps } from '@/lib/selectors';

gsap.registerPlugin(ScrollTrigger);

export function ArtOfPastaSection() {
  const steps = useMemo(() => getKitchenSteps(), []);
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );

  const wrapperRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isDesktop || reducedMotion) return;
    const wrapper = wrapperRef.current;
    const backdrop = backdropRef.current;
    if (!wrapper || !backdrop) return;

    const ctx = gsap.context(() => {
      // Subtle <= 8% vertical parallax on full-bleed backdrop
      gsap.fromTo(
        backdrop,
        { yPercent: -4 },
        {
          yPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: wrapper,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );

      // Pinned 6-step scroll progress (total <= 300vh)
      ScrollTrigger.create({
        trigger: wrapper,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.4,
        onUpdate: (self) => {
          const idx = Math.min(
            steps.length - 1,
            Math.max(0, Math.floor(self.progress * steps.length * 0.999)),
          );
          setActiveIndex(idx);
        },
      });
    }, wrapper);

    return () => ctx.revert();
  }, [isDesktop, reducedMotion, steps.length]);

  const currentStep = steps[activeIndex] ?? steps[0]!;

  return (
    <section
      id="art-of-pasta"
      data-section-id="art-of-pasta"
      aria-labelledby="art-of-pasta-heading"
      className="nocturne-surface-espresso relative w-full text-ivory"
    >
      {/* Desktop pinned stage (<= 300vh) */}
      {isDesktop && !reducedMotion ? (
        <div ref={wrapperRef} className="relative h-[280vh] w-full">
          <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden">
            {/* Full-bleed crossfading backdrop with <= 8% parallax */}
            <div ref={backdropRef} className="absolute inset-0 scale-110 will-change-transform">
              {steps.map((step, idx) => (
                <div
                  key={step.id}
                  aria-hidden="true"
                  className={[
                    'absolute inset-0 transition-opacity duration-700 ease-atelier',
                    idx === activeIndex ? 'opacity-100' : 'opacity-0',
                  ].join(' ')}
                >
                  <ResponsiveImage
                    imageRef={step.imageRef}
                    alt=""
                    decorative
                    sizes="100vw"
                    className="h-full w-full"
                  />
                </div>
              ))}
              <div className="absolute inset-0 bg-gradient-to-r from-espresso/95 via-espresso/75 to-espresso/45" />
            </div>

            <div className="relative z-10 mx-auto grid w-full max-w-7xl gap-12 px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-10">
              <div>
                <p className="font-script-accent text-gold">Fatta a Mano</p>
                <h2 id="art-of-pasta-heading" className="mt-1 font-serif text-h2 text-ivory">
                  Made by hand.
                  <br />
                  <span className="italic text-cream">Loved by the soul.</span>
                </h2>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-cream">
                  True pasta begins long before a flame is lit — in patient kneading, cool wood,
                  and dough shaped by hand so every sauce finds its quiet natural home.
                </p>

                {/* Step pills */}
                <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Pasta craft stages">
                  {steps.map((step, idx) => {
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveIndex(idx)}
                        className={[
                          'min-h-[40px] rounded-sm border px-3 py-1.5 text-xs font-sans uppercase tracking-[0.14em] transition-colors cursor-pointer',
                          active
                            ? 'border-gold bg-wine text-ivory'
                            : 'border-[var(--border-gold-subtle)] bg-espresso/70 text-cream/80 hover:border-gold',
                        ].join(' ')}
                      >
                        {step.stepNumber} · {step.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active step caption card */}
              <div
                aria-live="polite"
                className="rounded-sm border border-[var(--border-gold-strong)] bg-espresso/90 p-8 shadow-warm"
              >
                <div className="flex items-center justify-between border-b border-[var(--border-gold-subtle)] pb-4">
                  <span className="font-serif text-4xl text-gold tabular-nums">
                    {currentStep.stepNumber}
                  </span>
                  <span className="font-script-accent text-cream">
                    {currentStep.italianTitle}
                  </span>
                </div>
                <h3 className="mt-5 font-serif text-h3 text-ivory">{currentStep.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-cream">
                  {currentStep.caption}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mobile & Reduced-Motion unpinned 6-step vertical sequence */
        <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <p className="font-script-accent text-gold">Fatta a Mano</p>
          <h2 id="art-of-pasta-heading" className="mt-1 font-serif text-h2 text-ivory">
            Made by hand. <span className="italic text-cream">Loved by the soul.</span>
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-cream">
            True pasta begins long before a flame is lit — in patient kneading, cool wood, and
            dough shaped by hand so every sauce finds its quiet natural home.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {steps.map((step) => (
              <article
                key={step.id}
                className="overflow-hidden rounded-sm border border-[var(--border-gold-subtle)] bg-wine/50 shadow-warm"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <ResponsiveImage
                    imageRef={step.imageRef}
                    alt={step.title}
                    sizes="(max-width: 768px) 92vw, 480px"
                    className="h-full w-full"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-2xl text-gold tabular-nums">
                      {step.stepNumber}
                    </span>
                    <span className="font-script-accent text-cream">{step.italianTitle}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl text-ivory">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-cream/90">{step.caption}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
