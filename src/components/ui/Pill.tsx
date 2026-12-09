import type { ReactNode } from 'react';

interface PillProps {
  children: ReactNode;
  tone?: 'dark' | 'light' | 'accent';
  className?: string;
}

const TONE_CLASSES = {
  dark: 'border-[var(--border-gold-subtle)] bg-espresso/60 text-cream',
  light: 'border-[var(--border-dark-subtle)] bg-cream/65 text-espresso',
  accent: 'border-gold/60 bg-cherry/80 text-ivory',
};

export function Pill({ children, tone = 'dark', className = '' }: PillProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-sans tracking-wide',
        TONE_CLASSES[tone],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}
