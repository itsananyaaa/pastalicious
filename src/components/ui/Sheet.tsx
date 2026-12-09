import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { activateFocusTrap } from '@/lib/a11y';
import { ATELIER_EASE, useReducedMotion } from '@/lib/motion';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

export function Sheet({ open, onClose, title, children, triggerRef }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open || !panelRef.current) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const release = activateFocusTrap(panelRef.current, onClose, triggerRef?.current);
    return () => {
      document.body.style.overflow = prevOverflow;
      release();
    };
  }, [open, onClose, triggerRef]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3 }}
            className="fixed inset-0 bg-espresso/75"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
            transition={{ duration: reducedMotion ? 0 : 0.42, ease: ATELIER_EASE }}
            className="relative z-10 max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-t-lg border border-[var(--border-gold-subtle)] bg-ivory p-6 text-espresso shadow-warm md:rounded-sm md:p-8"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-gold-subtle)] pb-3">
              <h3 className="font-serif text-2xl text-espresso">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="flex h-11 w-11 items-center justify-center rounded-sm text-espresso transition-colors hover:bg-cream cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
