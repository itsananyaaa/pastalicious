import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { FloatingIngredient } from '@/components/media/FloatingIngredient';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { Button } from '@/components/ui/Button';
import { PriceTag } from '@/components/ui/PriceTag';
import { VegMark } from '@/components/ui/VegMark';
import type { Dish } from '@/data/types';
import { useReducedMotion } from '@/lib/motion';
import { getHeroDishes, getRestaurantConfig } from '@/lib/selectors';

const DishDetailDialog = lazy(() =>
  import('./DishDetailDialog').then((m) => ({ default: m.DishDetailDialog })),
);

interface HeroSectionProps {
  onJumpToMenuDish?: (dish: Dish) => void;
}

function normalizeAngleDiff(target: number, current: number): number {
  let diff = (target - current) % 360;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return current + diff;
}

const AMBIENT_DEG_PER_SEC = 2.8; // Gentle slow continuous rotation

export function HeroSection({ onJumpToMenuDish }: HeroSectionProps) {
  const dishes = useMemo(() => getHeroDishes(), []);
  const restaurant = useMemo(() => getRestaurantConfig(), []);
  const reducedMotion = useReducedMotion();
  const total = dishes.length;
  const stepDeg = 360 / Math.max(1, total);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [modalDish, setModalDish] = useState<Dish | null>(null);
  const [isOffscreen, setIsOffscreen] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const tableStageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const plateRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const discoverBtnRef = useRef<HTMLButtonElement>(null);

  const currentAngleRef = useRef(0);
  const selectedIndexRef = useRef(0);
  const hoverPauseRef = useRef(false);
  const userPauseUntilRef = useRef(0);
  const dragStateRef = useRef({
    active: false,
    pointerId: -1,
    startAngle: 0,
    ringStartAngle: 0,
    lastAngle: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
  });

  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
  }, [selectedIndex]);

  const applyRingTransform = useCallback(
    (ringAngleDeg: number, animate: boolean, activeIdx = selectedIndexRef.current) => {
      currentAngleRef.current = ringAngleDeg;
      const ringEl = ringRef.current;
      if (!ringEl) return;

      const duration = animate && !reducedMotion ? '700ms' : '0ms';
      const easing = 'cubic-bezier(0.22, 0.61, 0.36, 1)';
      ringEl.style.transition = animate ? `transform ${duration} ${easing}` : 'none';
      ringEl.style.transform = `rotate(${ringAngleDeg.toFixed(3)}deg)`;

      plateRefs.current.forEach((btn, idx) => {
        if (!btn) return;
        const dishAngle = idx * stepDeg;
        const isSelected = idx === activeIdx;
        const scale = isSelected ? 1.18 : 0.96;
        // Counter-rotate plate continuously so food stays upright relative to viewer
        const counterDeg = -(ringAngleDeg + dishAngle);
        btn.style.transition = animate ? `transform ${duration} ${easing}` : 'none';
        btn.style.transform = `rotate(${counterDeg.toFixed(3)}deg) scale(${scale})`;
      });
    },
    [reducedMotion, stepDeg],
  );

  const selectDishIndex = useCallback(
    (nextIndex: number) => {
      const wrapped = ((nextIndex % total) + total) % total;
      selectedIndexRef.current = wrapped;
      setSelectedIndex(wrapped);
      userPauseUntilRef.current = performance.now() + 4500;
      const targetAngle = normalizeAngleDiff(-wrapped * stepDeg, currentAngleRef.current);
      applyRingTransform(targetAngle, true, wrapped);
    },
    [applyRingTransform, stepDeg, total],
  );

  // Slow continuous ambient rotation via rAF (zero React re-renders per frame)
  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;

      const paused =
        dragStateRef.current.active ||
        hoverPauseRef.current ||
        modalDish !== null ||
        isOffscreen ||
        now < userPauseUntilRef.current;

      if (!paused) {
        const nextAngle = currentAngleRef.current - AMBIENT_DEG_PER_SEC * dt;
        const focalIndex =
          ((Math.round(-nextAngle / stepDeg) % total) + total) % total;
        if (focalIndex !== selectedIndexRef.current) {
          selectedIndexRef.current = focalIndex;
          setSelectedIndex(focalIndex);
        }
        applyRingTransform(nextAngle, false, focalIndex);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [applyRingTransform, isOffscreen, modalDish, reducedMotion, stepDeg, total]);

  // Keyboard arrow navigation when focus is inside hero
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const handleKey = (e: KeyboardEvent) => {
      if (!el.contains(document.activeElement)) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        selectDishIndex(selectedIndex + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        selectDishIndex(selectedIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectDishIndex, selectedIndex]);

  // Pause floating ingredients & ambient rotation when hero leaves viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setIsOffscreen(!entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Subtle <= 6px desktop pointer tilt parallax written directly to CSS variables
  useEffect(() => {
    const el = sectionRef.current;
    const stage = tableStageRef.current;
    if (!el || !stage || reducedMotion) return;

    const isDesktop = () => window.matchMedia('(pointer: fine) and (min-width: 768px)').matches;
    let rafId = 0;

    const handleMove = (e: PointerEvent) => {
      if (!isDesktop() || dragStateRef.current.active) return;
      const rect = el.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        stage.style.setProperty('--parallax-x', `${(nx * 5.5).toFixed(2)}px`);
        stage.style.setProperty('--parallax-y', `${(ny * 5.5).toFixed(2)}px`);
      });
    };

    const handleLeave = () => {
      cancelAnimationFrame(rafId);
      stage.style.setProperty('--parallax-x', '0px');
      stage.style.setProperty('--parallax-y', '0px');
    };

    el.addEventListener('pointermove', handleMove);
    el.addEventListener('pointerleave', handleLeave);
    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', handleMove);
      el.removeEventListener('pointerleave', handleLeave);
    };
  }, [reducedMotion]);

  const getPointerAngle = (clientX: number, clientY: number): number => {
    const ringEl = ringRef.current;
    if (!ringEl) return 0;
    const rect = ringEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button[data-nav-arrow]')) return;

    const pointerAngle = getPointerAngle(e.clientX, e.clientY);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startAngle: pointerAngle,
      ringStartAngle: currentAngleRef.current,
      lastAngle: pointerAngle,
      lastTime: performance.now(),
      velocity: 0,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const pointerAngle = getPointerAngle(e.clientX, e.clientY);
    const deltaFromStart = normalizeAngleDiff(pointerAngle, drag.startAngle) - drag.startAngle;
    if (Math.abs(deltaFromStart) > 2.5) {
      drag.moved = true;
    }

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    const stepDelta = normalizeAngleDiff(pointerAngle, drag.lastAngle) - drag.lastAngle;
    drag.velocity = stepDelta / dt;
    drag.lastAngle = pointerAngle;
    drag.lastTime = now;

    applyRingTransform(drag.ringStartAngle + deltaFromStart, false);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!drag.moved) return;

    const inertiaDeg = reducedMotion ? 0 : Math.max(-55, Math.min(55, drag.velocity * 180));
    const projectedAngle = currentAngleRef.current + inertiaDeg;
    const rawIndex = Math.round(-projectedAngle / stepDeg);
    const wrapped = ((rawIndex % total) + total) % total;
    selectedIndexRef.current = wrapped;
    setSelectedIndex(wrapped);
    userPauseUntilRef.current = performance.now() + 4500;
    const snapTarget = normalizeAngleDiff(-wrapped * stepDeg, currentAngleRef.current);
    applyRingTransform(snapTarget, true, wrapped);
  };

  const activeDish = dishes[selectedIndex] ?? dishes[0]!;

  return (
    <section
      ref={sectionRef}
      id="hero"
      data-section-id="hero"
      aria-labelledby="hero-headline"
      className="nocturne-surface-wine relative min-h-[100dvh] w-full overflow-hidden pt-[calc(var(--nav-height)+1.5rem)] pb-14 text-ivory lg:pb-16"
    >
      {/* Floating ingredient cutouts — placed strictly in open negative space away from text and buttons */}
      <FloatingIngredient
        imageRef="ingredient-basil"
        alt="Fresh basil leaf"
        paused={isOffscreen}
        durationSec={8.5}
        rotateDeg={14}
        className="hidden xl:block absolute left-[41%] top-[14%] z-0 h-16 w-16 opacity-90"
      />
      <FloatingIngredient
        imageRef="ingredient-tomato"
        alt="Cherry tomato"
        paused={isOffscreen}
        delaySec={1.4}
        durationSec={10}
        rotateDeg={-10}
        className="absolute right-[5%] top-[14%] lg:right-[6%] lg:top-[15%] z-0 h-11 w-11 md:h-16 md:w-16"
      />
      <FloatingIngredient
        imageRef="ingredient-parmesan"
        alt="Aged Parmigiano shard"
        paused={isOffscreen}
        delaySec={0.8}
        durationSec={11}
        rotateDeg={8}
        className="absolute left-[4%] bottom-[3%] lg:left-[40%] lg:bottom-[10%] z-0 h-12 w-12 md:h-20 md:w-20"
      />
      <FloatingIngredient
        imageRef="ingredient-basil"
        alt="Sweet basil leaf"
        paused={isOffscreen}
        delaySec={2.4}
        durationSec={12}
        rotateDeg={-18}
        className="absolute right-[4%] bottom-[26%] lg:right-[4%] lg:bottom-[10%] z-0 h-11 w-11 md:h-16 md:w-16"
      />
      <FloatingIngredient
        imageRef="ingredient-pepper"
        alt="Cracked black peppercorns"
        paused={isOffscreen}
        delaySec={2.1}
        durationSec={9.5}
        rotateDeg={-16}
        className="hidden xl:block absolute left-[24%] bottom-[4%] z-0 h-12 w-12 opacity-90"
      />

      <div className="relative z-20 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.25fr] lg:px-10">
        {/* Left: Editorial Copy & Live Dish Information */}
        <div className="flex min-w-0 flex-col items-start">
          <p className="font-script-accent text-gold">{restaurant.italianTagline}</p>

          <h1 id="hero-headline" className="mt-2 font-serif text-hero text-ivory">
            A Table of
            <br />
            <span className="italic font-normal text-cream">Italian Art</span>
          </h1>

          {/* Hairline gold divider */}
          <div className="my-6 flex w-full max-w-md items-center gap-4">
            <span className="h-px flex-1 bg-[var(--border-gold-strong)]" />
            <span className="font-sans text-[11px] uppercase tracking-[0.22em] text-gold tabular-nums">
              {String(selectedIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
          </div>

          {/* Selected dish info — polite live region */}
          <div aria-live="polite" aria-atomic="true" className="min-h-[195px] w-full max-w-lg">
            <div
              key={activeDish.id}
              className={reducedMotion ? '' : 'animate-[atelier-fade-in_550ms_var(--ease-atelier)]'}
            >
              <div className="flex flex-wrap items-center gap-3">
                <VegMark vegetarian={activeDish.vegetarian} surface="dark" />
                {activeDish.badge && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-gold-subtle)] bg-cherry/60 px-2.5 py-0.5 text-[11px] uppercase tracking-[0.12em] text-cream">
                    <Sparkles className="h-3 w-3 text-gold" aria-hidden="true" />
                    {activeDish.badge}
                  </span>
                )}
              </div>

              <h2 className="mt-2 font-script-accent text-gold">{activeDish.name}</h2>

              <p className="mt-2 max-w-md text-base leading-relaxed text-cream">
                {activeDish.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5">
                <PriceTag priceINR={activeDish.priceINR} className="text-3xl text-ivory" />
                <Button
                  ref={discoverBtnRef}
                  variant="primary"
                  onClick={() => setModalDish(activeDish)}
                >
                  Discover the dish
                </Button>
              </div>
            </div>
          </div>

          {/* Controls: Prev / Next + Scroll indicator */}
          <div className="mt-8 flex w-full max-w-md flex-wrap items-center justify-between gap-3 border-t border-[var(--border-gold-subtle)] pt-5">
            <div className="flex items-center gap-2" role="group" aria-label="Rotate dish table">
              <button
                type="button"
                data-nav-arrow="prev"
                onClick={() => selectDishIndex(selectedIndex - 1)}
                aria-label="Previous signature dish"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-gold-strong)] text-ivory transition-colors hover:bg-gold/15 cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-nav-arrow="next"
                onClick={() => selectDishIndex(selectedIndex + 1)}
                aria-label="Next signature dish"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-gold-strong)] text-ivory transition-colors hover:bg-gold/15 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="ml-1.5 text-xs uppercase tracking-[0.12em] text-cream/85">
                Drag or arrows
              </span>
            </div>

            <a
              href="#build-table"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-gold transition-colors hover:text-ivory"
            >
              <span>Scroll</span>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Right / Bottom Mobile: Top-Down Slowly Rotating Dining Table with Larger Plates */}
        <div className="relative w-full min-w-0">
          <div
            ref={tableStageRef}
            onPointerEnter={() => {
              hoverPauseRef.current = true;
            }}
            onPointerLeave={() => {
              hoverPauseRef.current = false;
            }}
            className="relative left-1/2 -translate-x-1/2 flex w-[120vw] max-w-[700px] sm:left-0 sm:translate-x-0 sm:mx-auto sm:w-full items-center justify-center touch-pan-y select-none"
            style={{
              ['--parallax-x' as string]: '0px',
              ['--parallax-y' as string]: '0px',
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            role="region"
            aria-roledescription="rotating dish table"
            aria-label="Interactive rotating signature pasta table. Use left and right arrow keys or drag to spin."
          >
            <div
              className="relative aspect-square w-full rounded-full border-2 border-[var(--border-gold-strong)] shadow-[0_32px_70px_-14px_rgba(14,6,8,0.85)] overflow-hidden bg-espresso"
              style={{
                transform: 'translate3d(var(--parallax-x, 0px), var(--parallax-y, 0px), 0)',
                transition: reducedMotion ? 'none' : 'transform 280ms ease-out',
              }}
            >
              <ResponsiveImage
                imageRef="hero-table-surface"
                alt=""
                decorative
                priority
                sizes="(max-width: 768px) 120vw, 700px"
                className="h-full w-full rounded-full"
                imgClassName="h-full w-full rounded-full object-cover scale-105"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,transparent_38%,rgba(8,14,28,0.58)_100%)]"
              />
              {/* Linen double-hairline rim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[10%] rounded-full border border-gold/40"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[11.5%] rounded-full border border-gold/20"
              />

              {/* Centerpiece candle & Atelier crest */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-gold/60 bg-espresso/90 text-center shadow-plate"
              >
                <span
                  className={[
                    'h-3.5 w-3.5 rounded-full bg-gold shadow-[0_0_24px_8px_rgba(183,149,88,0.75)]',
                    reducedMotion ? '' : 'animate-pulse',
                  ].join(' ')}
                />
                <span className="mt-1.5 font-serif text-xs italic tracking-wide text-cream">
                  Atelier
                </span>
              </div>

              {/* Rotating Ring holding 8 larger counter-rotated plates */}
              <div
                ref={ringRef}
                className="absolute inset-0 will-change-transform cursor-grab active:cursor-grabbing"
                style={{ transform: 'rotate(0deg)' }}
              >
                {dishes.map((dish, idx) => {
                  const focalBaseDeg = 48;
                  const posDeg = focalBaseDeg + idx * stepDeg;
                  const rad = (posDeg * Math.PI) / 180;
                  const radiusPct = 34.5;
                  const leftPct = 50 + radiusPct * Math.cos(rad);
                  const topPct = 50 + radiusPct * Math.sin(rad);
                  const isSelected = idx === selectedIndex;

                  return (
                    <div
                      key={dish.id}
                      className="absolute -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    >
                      <button
                        ref={(el) => {
                          plateRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => {
                          if (!dragStateRef.current.moved) {
                            selectDishIndex(idx);
                          }
                        }}
                        aria-label={`Select ${dish.name}`}
                        aria-pressed={isSelected}
                        className={[
                          'relative block h-24 w-24 sm:h-32 sm:w-32 md:h-36 md:w-36 lg:h-[9.5rem] lg:w-[9.5rem] rounded-full',
                          'shadow-plate focus-visible:ring-2 focus-visible:ring-gold cursor-pointer',
                          isSelected ? 'ring-2 ring-gold ring-offset-2 ring-offset-espresso' : '',
                        ].join(' ')}
                        style={{
                          transform: `rotate(${-idx * stepDeg}deg) scale(${isSelected ? 1.18 : 0.96})`,
                        }}
                      >
                        <ResponsiveImage
                          imageRef={dish.topDownImage ?? dish.image}
                          alt={dish.name}
                          priority={idx === 0}
                          sizes="180px"
                          className="h-full w-full rounded-full"
                          imgClassName="h-full w-full rounded-full object-cover"
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {modalDish && (
        <Suspense fallback={null}>
          <DishDetailDialog
            dish={modalDish}
            onClose={() => setModalDish(null)}
            onViewInMenu={(dish) => onJumpToMenuDish?.(dish)}
            triggerRef={discoverBtnRef}
          />
        </Suspense>
      )}
    </section>
  );
}
