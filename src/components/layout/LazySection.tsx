import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';

interface LazySectionProps {
  id: string;
  forceMount?: boolean;
  fallbackHeightClass?: string;
  children: ReactNode;
}

/**
 * Delays mounting heavy interactive sections until near viewport (or explicitly triggered),
 * keeping initial JS parse & paint lean while preserving anchor jump targets.
 */
export function LazySection({
  id,
  forceMount = false,
  fallbackHeightClass = 'min-h-[60vh]',
  children,
}: LazySectionProps) {
  const [mounted, setMounted] = useState(forceMount);
  const anchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (forceMount) {
      setMounted(true);
      return;
    }
    if (typeof window !== 'undefined' && window.location.hash === `#${id}`) {
      setMounted(true);
      return;
    }
    const el = anchorRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: '140px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [forceMount, id]);

  if (mounted) {
    return (
      <Suspense fallback={<div id={id} className={fallbackHeightClass} />}>
        {children}
      </Suspense>
    );
  }

  return <div ref={anchorRef} id={id} data-section-id={id} className={fallbackHeightClass} />;
}
