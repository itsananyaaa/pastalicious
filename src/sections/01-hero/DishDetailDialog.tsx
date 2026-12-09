import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Check, Flame, Plus, X } from 'lucide-react';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { PriceTag } from '@/components/ui/PriceTag';
import { VegMark } from '@/components/ui/VegMark';
import type { Dish } from '@/data/types';
import { activateFocusTrap } from '@/lib/a11y';
import { ATELIER_EASE, useReducedMotion } from '@/lib/motion';
import { usePreorderStore } from '@/state/preorder.store';

interface DishDetailDialogProps {
  dish: Dish | null;
  onClose: () => void;
  onViewInMenu: (dish: Dish) => void;
  triggerRef: React.RefObject<HTMLElement | null>;
}

export function DishDetailDialog({
  dish,
  onClose,
  onViewInMenu,
  triggerRef,
}: DishDetailDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const addItem = usePreorderStore((s) => s.addItem);
  const items = usePreorderStore((s) => s.items);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setJustAdded(false);
  }, [dish?.id]);

  useEffect(() => {
    if (!dish || !panelRef.current) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const release = activateFocusTrap(panelRef.current, onClose, triggerRef.current);
    return () => {
      document.body.style.overflow = prevOverflow;
      release();
    };
  }, [dish, onClose, triggerRef]);

  const countOnTable = dish ? (items[dish.id] ?? 0) : 0;

  return (
    <AnimatePresence>
      {dish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3 }}
            className="fixed inset-0 bg-espresso/80"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="discover-dish-title"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.45, ease: ATELIER_EASE }}
            className="relative z-10 grid max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-sm border border-[var(--border-gold-strong)] bg-ivory text-espresso shadow-warm md:grid-cols-[1.08fr_1fr]"
          >
            <div className="relative min-h-[260px] bg-espresso md:min-h-[460px]">
              <ResponsiveImage
                imageRef={dish.image}
                alt={dish.name}
                sizes="(max-width: 768px) 92vw, 480px"
                className="h-full w-full"
                imgClassName="h-full w-full object-cover"
              />
              {dish.badge && (
                <span className="absolute left-4 top-4 rounded-full border border-gold/70 bg-espresso/90 px-3 py-1 text-xs font-sans uppercase tracking-[0.14em] text-ivory">
                  {dish.badge}
                </span>
              )}
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    {dish.italianTag && (
                      <p className="font-script-accent text-[var(--text-gold-on-light)]">
                        {dish.italianTag}
                      </p>
                    )}
                    <h3
                      id="discover-dish-title"
                      className="mt-1 font-serif text-h3 text-espresso"
                    >
                      {dish.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dish details"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[var(--border-dark-subtle)] text-espresso transition-colors hover:bg-cream cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 border-y border-[var(--border-gold-subtle)] py-3">
                  <PriceTag priceINR={dish.priceINR} className="text-2xl text-espresso" />
                  <span className="text-gold" aria-hidden="true">•</span>
                  <VegMark vegetarian={dish.vegetarian} surface="light" />
                  {typeof dish.spiceLevel === 'number' && dish.spiceLevel > 0 && (
                    <>
                      <span className="text-gold" aria-hidden="true">•</span>
                      <span className="inline-flex items-center gap-1 text-xs text-[var(--text-accent-on-light)] font-medium">
                        <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                        Warm spice ({dish.spiceLevel}/3)
                      </span>
                    </>
                  )}
                </div>

                <p className="mt-5 text-base leading-relaxed text-[var(--text-on-light-muted)]">
                  {dish.longDescription}
                </p>

                <div className="mt-6">
                  <p className="text-xs font-sans uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
                    Key Ingredients
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {dish.ingredients.map((ing) => (
                      <Pill key={ing} tone="light">
                        {ing}
                      </Pill>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[var(--border-gold-subtle)] pt-5">
                <Button
                  variant="primary"
                  onClick={() => {
                    addItem(dish.id, 1);
                    setJustAdded(true);
                  }}
                >
                  {justAdded ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Added to table ({countOnTable})
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add to my table{countOnTable > 0 ? ` (${countOnTable})` : ''}
                    </>
                  )}
                </Button>

                <Button
                  variant="secondary"
                  onClick={() => {
                    onClose();
                    onViewInMenu(dish);
                  }}
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  View in menu
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
