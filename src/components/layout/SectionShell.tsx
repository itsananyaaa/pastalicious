import type { ReactNode } from 'react';

type SectionTone = 'wine' | 'espresso' | 'ivory' | 'cream' | 'dessert';

interface SectionShellProps {
  id: string;
  tone: SectionTone;
  ariaLabelledBy?: string;
  className?: string;
  children: ReactNode;
}

const TONE_CLASSES: Record<SectionTone, string> = {
  wine: 'nocturne-surface-wine text-ivory',
  espresso: 'nocturne-surface-espresso text-ivory',
  ivory: 'linen-surface-light text-espresso',
  cream: 'linen-surface-cream text-espresso',
  dessert: 'bg-cherry text-ivory',
};

export function SectionShell({
  id,
  tone,
  ariaLabelledBy,
  className = '',
  children,
}: SectionShellProps) {
  return (
    <section
      id={id}
      aria-labelledby={ariaLabelledBy}
      data-section-id={id}
      className={[
        'relative w-full py-20 md:py-28 lg:py-32',
        TONE_CLASSES[tone],
        className,
      ].join(' ')}
    >
      {children}
    </section>
  );
}
