import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check, Plus } from 'lucide-react';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { PriceTag } from '@/components/ui/PriceTag';
import { VegMark } from '@/components/ui/VegMark';
import { useReducedMotion } from '@/lib/motion';
import { getReelDishes } from '@/lib/selectors';
import { usePreorderStore } from '@/state/preorder.store';

gsap.registerPlugin(ScrollTrigger);

export function PastaReelSection() {
  const dishes = useMemo(() => getReelDishes(), []);
  const reducedMotion = useReducedMotion();
  const addItem = usePreorderStore((s) => s.addItem);
  const items = usePreorderStore((s) => s.items);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );

  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const mobileCarouselRef = useRef<HTMLDivElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const maxTravelRef = useRef(0);

  useEffect(() => {
    const updateViewport = () => setIsDesktop(window.innerWidth >= 768);
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  // Desktop GSAP horizontal scroll driven by vertical scroll progress (no wheel hijacking)
  useEffect(() => {
    if (!isDesktop || reducedMotion) return;
    const wrapper = wrapperRef.current;
    const track = trackRef.current;
    if (!wrapper || !track) return;

    const computeAndSet = () => {
      const travel = Math.max(0, track.scrollWidth - window.innerWidth + 80);
      maxTravelRef.current = travel;
      wrapper.style.height = `${travel + window.innerHeight}px`;
    };

    computeAndSet();

    const ctx = gsap.context(() => {
      const tween = gsap.to(track, {
        x: () => -Math.max(0, track.scrollWidth - window.innerWidth + 80),
        ease: 'none',
        scrollTrigger: {
          trigger: wrapper,
          start: 'top top',
          end: () => `+=${Math.max(1, track.scrollWidth - window.innerWidth + 80)}`,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.min(
              dishes.length - 1,
              Math.max(0, Math.round(self.progress * (dishes.length - 1))),
            );
            setActiveIndex(idx);

            // Mild inner image parallax per card via CSS variable --card-parallax
            const cards = track.querySelectorAll<HTMLElement>('[data-reel-card]');
            cards.forEach((card, cardIdx) => {
              const cardCenter = cardIdx / Math.max(1, dishes.length - 1);
              const delta = Math.max(-1, Math.min(1, (self.progress - cardCenter) * 3.5));
              card.style.setProperty('--card-parallax', `${(delta * 18).toFixed(1)}px`);
            });
          },
        },
      });
      stRef.current = tween.scrollTrigger ?? null;
    }, wrapper);

    let resizeTimer = 0;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        computeAndSet();
        ScrollTrigger.refresh();
      }, 150);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(track);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      window.removeEventListener('orientationchange', handleResize);
      stRef.current = null;
      ctx.revert();
      if (wrapper) wrapper.style.height = '';
    };
  }, [dishes.length, isDesktop, reducedMotion]);

  const scrollToCard = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(dishes.length - 1, index));
      setActiveIndex(clamped);

      if (!isDesktop || reducedMotion) {
        const container = mobileCarouselRef.current;
        const card = container?.children[clamped] as HTMLElement | undefined;
        card?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
        return;
      }

      const st = stRef.current;
      if (st) {
        const progress = clamped / Math.max(1, dishes.length - 1);
        const y = st.start + (st.end - st.start) * progress;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    },
    [dishes.length, isDesktop, reducedMotion],
  );

  // Mobile native scroll-snap active indicator sync
  const handleMobileScroll = () => {
    const el = mobileCarouselRef.current;
    if (!el) return;
    const cardWidth = el.clientWidth * 0.84;
    const idx = Math.round(el.scrollLeft / Math.max(1, cardWidth));
    setActiveIndex(Math.max(0, Math.min(dishes.length - 1, idx)));
  };

  return (
    <section
      id="pasta-reel"
      data-section-id="pasta-reel"
      aria-labelledby="reel-heading"
      className="nocturne-surface-wine relative w-full text-ivory"
    >
      <div
        ref={wrapperRef}
        className={isDesktop && !reducedMotion ? 'relative w-full' : 'py-20'}
      >
        <div
          className={
            isDesktop && !reducedMotion
              ? 'sticky top-0 flex h-screen w-full flex-col justify-between overflow-hidden py-24'
              : 'flex flex-col gap-8'
          }
        >
          {/* Header + Segmented Progress */}
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-10">
            <div>
              <p className="font-script-accent text-gold">I Capolavori</p>
              <h2 id="reel-heading" className="mt-1 font-serif text-h2 text-ivory">
                The Signature Pasta Reel
              </h2>
            </div>

            <div className="flex flex-col items-start gap-2 lg:items-end">
              <div className="flex items-center gap-3">
                <span className="font-serif text-xl text-gold tabular-nums" aria-live="polite">
                  {String(activeIndex + 1).padStart(2, '0')} / {String(dishes.length).padStart(2, '0')}
                </span>
              </div>
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Signature pasta cards">
                {dishes.map((dish, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={dish.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Go to ${dish.name}`}
                      onClick={() => scrollToCard(idx)}
                      className="flex min-h-[28px] items-center px-0.5 cursor-pointer"
                    >
                      <span
                        className={[
                          'block h-1.5 rounded-full transition-all duration-300',
                          active ? 'w-8 bg-tomato' : 'w-4 bg-ivory/35 hover:bg-gold',
                        ].join(' ')}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Track: GSAP scrubbed on desktop, native scroll-snap on mobile / reduced motion */}
          <div
            ref={isDesktop && !reducedMotion ? trackRef : mobileCarouselRef}
            onScroll={isDesktop && !reducedMotion ? undefined : handleMobileScroll}
            className={
              isDesktop && !reducedMotion
                ? 'flex w-max items-center gap-8 px-10 lg:px-[10vw] will-change-transform'
                : 'flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 sm:px-6 pb-4 scrollbar-none'
            }
          >
            {dishes.map((dish, idx) => {
              const count = items[dish.id] ?? 0;
              return (
                <article
                  key={dish.id}
                  data-reel-card
                  aria-label={`${dish.name}, signature dish ${idx + 1} of ${dishes.length}`}
                  className={[
                    'group relative grid shrink-0 overflow-hidden rounded-sm border border-[var(--border-gold-subtle)] bg-espresso/90 shadow-warm',
                    'focus-within:ring-2 focus-within:ring-gold',
                    isDesktop && !reducedMotion
                      ? 'w-[76vw] max-w-[820px] grid-cols-[1.08fr_1fr]'
                      : 'w-[86vw] max-w-[440px] snap-center grid-cols-1',
                  ].join(' ')}
                >
                  {/* Large framed photo with mild inner parallax */}
                  <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[380px] overflow-hidden bg-cherry/30">
                    <div
                      className="h-full w-full will-change-transform"
                      style={{
                        transform: 'translate3d(var(--card-parallax, 0px), 0, 0) scale(1.06)',
                      }}
                    >
                      <ResponsiveImage
                        imageRef={dish.image}
                        alt={dish.name}
                        sizes="(max-width: 768px) 86vw, 440px"
                        className="h-full w-full"
                      />
                    </div>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-4 top-3 font-serif text-6xl md:text-7xl font-semibold tracking-tight text-transparent select-none"
                      style={{ WebkitTextStroke: '1px var(--gold)' }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  {/* Card Details */}
                  <div className="flex flex-col justify-between p-5 sm:p-7">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <VegMark vegetarian={dish.vegetarian} surface="dark" />
                        {dish.badge && <Pill tone="accent">{dish.badge}</Pill>}
                      </div>

                      <h3 className="mt-3 font-script-accent text-gold">{dish.name}</h3>

                      <p className="mt-2 text-sm leading-relaxed text-cream">
                        {dish.description}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {dish.ingredients.slice(0, 4).map((ing) => (
                          <Pill key={ing} tone="dark">
                            {ing}
                          </Pill>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--border-gold-subtle)] pt-4">
                      <PriceTag priceINR={dish.priceINR} className="text-2xl text-ivory" />
                      <Button
                        size="sm"
                        variant={count > 0 ? 'secondary' : 'primary'}
                        onFocus={() => {
                          if (isDesktop && !reducedMotion) scrollToCard(idx);
                        }}
                        onClick={() => addItem(dish.id, 1)}
                      >
                        {count > 0 ? (
                          <>
                            <Check className="h-4 w-4" aria-hidden="true" />
                            On table ({count})
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            Add to my table
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
