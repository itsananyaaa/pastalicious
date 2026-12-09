import { useCallback, useEffect, useState } from 'react';
import { getRestaurantConfig } from '@/lib/selectors';
import { useReducedMotion } from '@/lib/motion';

type CurtainPhase = 'closed' | 'opening' | 'done';

export const CURTAIN_HOLD_MS = 6200;
export const CURTAIN_OPEN_MS = 2400;

/**
 * Theatrical silk red curtain entrance loader.
 * Holds for ~6.2s so the entrance crest can be enjoyed clearly, then glides apart smoothly
 * over 2.4s (>8.6s total) on the GPU compositor without blocking interactions below once parting.
 */
export function CurtainLoader() {
  const reducedMotion = useReducedMotion();
  const restaurant = getRestaurantConfig();
  const [phase, setPhase] = useState<CurtainPhase>('closed');

  const triggerOpening = useCallback(() => {
    setPhase((prev) => (prev === 'closed' ? 'opening' : prev));
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      const quickDone = window.setTimeout(() => setPhase('done'), 250);
      return () => window.clearTimeout(quickDone);
    }

    let cancelled = false;
    let holdTimer: number | undefined;
    const startedAt = performance.now();

    const maxGuard = window.setTimeout(() => {
      if (!cancelled) triggerOpening();
    }, CURTAIN_HOLD_MS + 400);

    const fontsPromise =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready
        : Promise.resolve();

    void fontsPromise.then(() => {
      if (cancelled) return;
      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, CURTAIN_HOLD_MS - elapsed);
      holdTimer = window.setTimeout(() => {
        window.clearTimeout(maxGuard);
        if (!cancelled) triggerOpening();
      }, remaining);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(maxGuard);
      if (holdTimer !== undefined) window.clearTimeout(holdTimer);
    };
  }, [reducedMotion, triggerOpening]);

  useEffect(() => {
    if (phase !== 'opening') return;
    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, CURTAIN_OPEN_MS + 80);
    return () => window.clearTimeout(doneTimer);
  }, [phase]);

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
      {/* Warm center ambient reveal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-espresso/40"
        style={{
          opacity: isOpening ? 0 : 1,
          transition: 'opacity 1800ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Left Silk Red Curtain Wing — GPU translate3d + smooth gather only */}
      <div
        className="curtain-silk-wing absolute inset-y-0 left-0 w-1/2 origin-left will-change-transform border-r border-[var(--border-gold-strong)]"
        style={{
          transform: isOpening
            ? 'translate3d(-102%, 0, 0) scaleX(0.76)'
            : 'translate3d(0%, 0, 0) scaleX(1)',
          transition: `transform ${CURTAIN_OPEN_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-espresso/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-8 right-2 w-px bg-gradient-to-b from-transparent via-gold/75 to-transparent"
        />
      </div>

      {/* Right Silk Red Curtain Wing */}
      <div
        className="curtain-silk-wing absolute inset-y-0 right-0 w-1/2 origin-right will-change-transform border-l border-[var(--border-gold-strong)]"
        style={{
          transform: isOpening
            ? 'translate3d(102%, 0, 0) scaleX(0.76)'
            : 'translate3d(0%, 0, 0) scaleX(1)',
          transition: `transform ${CURTAIN_OPEN_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-espresso/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-8 left-2 w-px bg-gradient-to-b from-transparent via-gold/75 to-transparent"
        />
      </div>

      {/* Top Draped Valance Pelmet */}
      <div
        aria-hidden="true"
        className="curtain-silk-valance absolute inset-x-0 top-0 h-14 will-change-transform sm:h-20"
        style={{
          transform: isOpening ? 'translate3d(0, -108%, 0)' : 'translate3d(0, 0%, 0)',
          transition: 'transform 1900ms cubic-bezier(0.22, 1, 0.36, 1) 180ms',
        }}
      />

      {/* Centered Gold Seam, Crest & Enter Control */}
      <div
        className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center"
        style={{
          opacity: isOpening ? 0 : 1,
          transform: isOpening ? 'translate3d(0, -10px, 0) scale(0.97)' : 'translate3d(0, 0, 0) scale(1)',
          transition:
            'opacity 820ms cubic-bezier(0.22, 1, 0.36, 1), transform 950ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div className="rounded-sm border border-[var(--border-gold-strong)] bg-espresso/90 px-8 py-7 shadow-warm sm:px-12 sm:py-9">
          <p className="font-script-accent text-gold">{restaurant.italianTagline}</p>
          <p className="mt-1 font-serif text-4xl tracking-[0.14em] text-ivory uppercase sm:text-5xl">
            {restaurant.name}
          </p>
          <p className="mt-1 text-xs uppercase tracking-[0.26em] text-cream/85">
            {restaurant.tagline}
          </p>

          <div
            aria-hidden="true"
            className="mx-auto mt-5 h-[2px] w-36 overflow-hidden rounded-full bg-gold/25"
          >
            <div className="curtain-progress-fill h-full w-full bg-gold" />
          </div>

          <p className="mt-3 font-sans text-[11px] uppercase tracking-[0.26em] text-cream/85">
            Preparing Your Table
          </p>

          <button
            type="button"
            data-testid="curtain-enter-btn"
            onClick={triggerOpening}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-sm border border-[var(--border-gold-strong)] bg-wine/80 px-5 py-2 text-xs font-sans uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-cherry cursor-pointer"
          >
            Enter Dining Room →
          </button>
        </div>
      </div>
    </div>
  );
}
