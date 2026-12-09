import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, MoveHorizontal } from 'lucide-react';
import { SectionShell } from '@/components/layout/SectionShell';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { Button } from '@/components/ui/Button';
import { useReducedMotion } from '@/lib/motion';

export function InsideKitchenSection() {
  const reducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const splitPctRef = useRef(50);
  const rafRef = useRef(0);

  const [sliderValue, setSliderValue] = useState(50);

  const updateSplitDom = useCallback((pct: number) => {
    const clamped = Math.max(8, Math.min(92, pct));
    splitPctRef.current = clamped;
    const stage = stageRef.current;
    if (stage) {
      stage.style.setProperty('--split', `${clamped.toFixed(2)}%`);
    }
    setSliderValue(Math.round(clamped));
  }, []);

  const setFromPointerX = useCallback(
    (clientX: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => updateSplitDom(pct));
    },
    [updateSplitDom],
  );

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updateSplitDom(splitPctRef.current - step);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      updateSplitDom(splitPctRef.current + step);
    } else if (e.key === 'Home') {
      e.preventDefault();
      updateSplitDom(8);
    } else if (e.key === 'End') {
      e.preventDefault();
      updateSplitDom(92);
    }
  };

  const leftDominant = sliderValue >= 50;

  return (
    <SectionShell id="inside-kitchen" tone="espresso" ariaLabelledBy="kitchen-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-[var(--border-gold-subtle)] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-script-accent text-gold">Dietro le Quinte</p>
            <h2 id="kitchen-heading" className="mt-1 font-serif text-h2 text-ivory">
              Inside the Kitchen
            </h2>
          </div>
          <Button
            variant="secondary"
            onClick={() =>
              document.getElementById('menu-book')?.scrollIntoView({
                behavior: reducedMotion ? 'auto' : 'smooth',
              })
            }
          >
            Explore the menu
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {/* Split-screen image comparison */}
        <div
          ref={stageRef}
          style={{ ['--split' as string]: '50%' }}
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromPointerX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            setFromPointerX(e.clientX);
          }}
          onPointerUp={(e) => {
            draggingRef.current = false;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={(e) => {
            draggingRef.current = false;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          className="relative mt-10 aspect-[16/10] w-full overflow-hidden rounded-sm border border-[var(--border-gold-strong)] bg-wine shadow-warm select-none touch-pan-y"
        >
          {/* Right Base Layer: Sauce & Plating */}
          <div
            className={[
              'absolute inset-0',
              reducedMotion ? '' : 'animate-[atelier-kenburns_18s_ease-in-out_infinite_alternate]',
            ].join(' ')}
          >
            <ResponsiveImage
              imageRef="kitchen-plating"
              alt="Sauce and final plating at the pass"
              sizes="(max-width: 768px) 96vw, 1200px"
              className="h-full w-full"
            />
          </div>

          {/* Left Clipped Layer: Fresh Pasta Preparation */}
          <div
            className="absolute inset-0"
            style={{ clipPath: 'inset(0 calc(100% - var(--split, 50%)) 0 0)' }}
          >
            <div
              className={[
                'h-full w-full',
                reducedMotion ? '' : 'animate-[atelier-kenburns_18s_ease-in-out_infinite_alternate-reverse]',
              ].join(' ')}
            >
              <ResponsiveImage
                imageRef="kitchen-dough"
                alt="Fresh pasta dough and ribbon preparation"
                sizes="(max-width: 768px) 96vw, 1200px"
                className="h-full w-full"
              />
            </div>
          </div>

          {/* Side Badges */}
          <div className="pointer-events-none absolute left-4 top-4 rounded-sm border border-[var(--border-gold-subtle)] bg-espresso/90 px-3 py-1.5 text-xs uppercase tracking-[0.14em] text-ivory">
            Fresh Pasta Preparation
          </div>
          <div className="pointer-events-none absolute right-4 top-4 rounded-sm border border-[var(--border-gold-subtle)] bg-espresso/90 px-3 py-1.5 text-xs uppercase tracking-[0.14em] text-ivory">
            Sauce &amp; Plating
          </div>

          {/* Divider line + accessible slider handle */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Compare fresh pasta preparation and sauce plating"
            aria-valuemin={8}
            aria-valuemax={92}
            aria-valuenow={sliderValue}
            onKeyDown={handleKeyDown}
            style={{ left: 'var(--split, 50%)' }}
            className="absolute inset-y-0 z-20 -translate-x-1/2 cursor-ew-resize focus-visible:ring-2 focus-visible:ring-gold"
          >
            <span aria-hidden="true" className="block h-full w-0.5 bg-gold shadow-warm" />
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-gold bg-espresso text-ivory shadow-plate"
            >
              <MoveHorizontal className="h-5 w-5 text-gold" />
            </span>
          </div>
        </div>

        {/* Dynamic editorial copy updating by dominant side */}
        <div
          aria-live="polite"
          className="mt-6 flex flex-col gap-2 border-l-2 border-gold pl-5 md:flex-row md:items-center md:justify-between"
        >
          <div>
            <p className="text-xs font-sans uppercase tracking-[0.16em] text-gold">
              {leftDominant ? 'Focus: Fresh Pasta Preparation' : 'Focus: Sauce & Plating'}
            </p>
            <p className="mt-1 max-w-2xl text-base text-cream">
              {leftDominant
                ? 'Semolina and deep-yellow yolks are rested and cut by hand each afternoon before service begins.'
                : 'Starchy pasta water emulsifies butter, Parmigiano, and slow-simmered tomatoes to a satin glaze at the pass.'}
            </p>
          </div>
          <span className="text-xs uppercase tracking-[0.14em] text-cream/75 tabular-nums">
            Split {sliderValue}% / {100 - sliderValue}%
          </span>
        </div>
      </div>
    </SectionShell>
  );
}
