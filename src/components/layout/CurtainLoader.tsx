import { useEffect, useState } from 'react';
import { getRestaurantConfig } from '@/lib/selectors';
import { useReducedMotion } from '@/lib/motion';

type CurtainPhase = 'closed' | 'opening' | 'done';

/**
 * Theatrical silk red curtain entrance loader.
 * Waits briefly for webfont readiness, then gracefully parts the silk wings
 * outward without blocking pointer interactions on the dining room below.
 */
export function CurtainLoader() {
  const reducedMotion = useReducedMotion();
  const restaurant = getRestaurantConfig();
  const [phase, setPhase] = useState<CurtainPhase>('closed');

  useEffect(() => {
    if (reducedMotion) {
      const quickDone = window.setTimeout(() => setPhase('done'), 180);
      return () => window.clearTimeout(quickDone);
    }

    let cancelled = false;
    let openTimer: number | undefined;
    let unmountTimer: number | undefined;
    const minClosedMs = 380;
    const maxWaitMs = 780;
    const startedAt = performance.now();

    const beginOpening = () => {
      if (cancelled) return;
      setPhase('opening');
      unmountTimer = window.setTimeout(() => {
        if (!cancelled) setPhase('done');
      }, 1250);
    };

    const maxGuard = window.setTimeout(beginOpening, maxWaitMs);

    const fontsPromise =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready
        : Promise.resolve();

    void fontsPromise.then(() => {
      if (cancelled) return;
      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, minClosedMs - elapsed);
      openTimer = window.setTimeout(() => {
        window.clearTimeout(maxGuard);
        beginOpening();
      }, remaining);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(maxGuard);
      if (openTimer !== undefined) window.clearTimeout(openTimer);
      if (unmountTimer !== undefined) window.clearTimeout(unmountTimer);
    };
  }, [reducedMotion]);

  if (phase === 'done') return null;

  const isOpening = phase === 'opening';

  return (
    <div
      data-testid="curtain-loader"
      role={isOpening ? undefined : 'status'}
      aria-live={isOpening ? undefined : 'polite'}
      aria-hidden={isOpening}
      aria-label={isOpening ? undefined : 'Entering Pastalicious Dining Room'}
      className={[
        'fixed inset-0 z-[100] overflow-hidden select-none',
        isOpening ? 'pointer-events-none' : '',
      ].join(' ')}
    >
      {/* Left Silk Red Curtain Wing */}
      <div
        className="curtain-silk-wing absolute inset-y-0 left-0 w-1/2 origin-left border-r border-[var(--border-gold-strong)]"
        style={{
          transform: isOpening
            ? 'translate3d(-104%, 0, 0) scaleX(0.84) skewY(-1.4deg)'
            : 'translate3d(0%, 0, 0) scaleX(1) skewY(0deg)',
          transition: 'transform 1150ms cubic-bezier(0.22, 0.61, 0.36, 1)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-espresso/55 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-8 right-2 w-px bg-gradient-to-b from-transparent via-gold/70 to-transparent"
        />
      </div>

      {/* Right Silk Red Curtain Wing */}
      <div
        className="curtain-silk-wing absolute inset-y-0 right-0 w-1/2 origin-right border-l border-[var(--border-gold-strong)]"
        style={{
          transform: isOpening
            ? 'translate3d(104%, 0, 0) scaleX(0.84) skewY(1.4deg)'
            : 'translate3d(0%, 0, 0) scaleX(1) skewY(0deg)',
          transition: 'transform 1150ms cubic-bezier(0.22, 0.61, 0.36, 1)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-espresso/55 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-8 left-2 w-px bg-gradient-to-b from-transparent via-gold/70 to-transparent"
        />
      </div>

      {/* Top Draped Valance Pelmet */}
      <div
        aria-hidden="true"
        className="curtain-silk-valance absolute inset-x-0 top-0 h-14 sm:h-20"
        style={{
          transform: isOpening ? 'translate3d(0, -110%, 0)' : 'translate3d(0, 0%, 0)',
          transition: 'transform 950ms cubic-bezier(0.22, 0.61, 0.36, 1) 90ms',
        }}
      />

      {/* Centered Gold Seam & Crest */}
      <div
        className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center"
        style={{
          opacity: isOpening ? 0 : 1,
          transform: isOpening ? 'scale(0.96)' : 'scale(1)',
          transition:
            'opacity 460ms cubic-bezier(0.22, 0.61, 0.36, 1), transform 520ms cubic-bezier(0.22, 0.61, 0.36, 1)',
        }}
      >
        <div className="rounded-sm border border-[var(--border-gold-strong)] bg-espresso/85 px-8 py-6 shadow-warm">
          <p className="font-script-accent text-gold">{restaurant.italianTagline}</p>
          <p className="mt-1 font-serif text-4xl tracking-[0.14em] text-ivory uppercase sm:text-5xl">
            {restaurant.name}
          </p>
          <div className="curtain-crest-pulse mx-auto mt-4 h-px w-28 bg-gradient-to-r from-transparent via-gold to-transparent" />
          <p className="mt-3 font-sans text-[11px] uppercase tracking-[0.26em] text-cream/85">
            Opening the Atelier
          </p>
        </div>
      </div>
    </div>
  );
}
