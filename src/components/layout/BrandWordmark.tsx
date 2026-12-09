interface BrandWordmarkProps {
  tone?: 'light' | 'dark';
  compact?: boolean;
}

/**
 * Custom SVG crest + editorial wordmark for Pastalicious.
 */
export function BrandWordmark({ tone = 'light', compact = false }: BrandWordmarkProps) {
  const ink = tone === 'light' ? 'text-ivory' : 'text-espresso';

  return (
    <span className={['inline-flex items-center gap-3 select-none', ink].join(' ')}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="18" cy="18" r="16.5" stroke="var(--gold)" strokeWidth="1.2" />
        <circle cx="18" cy="18" r="12.5" stroke="var(--gold)" strokeOpacity="0.45" strokeWidth="0.8" />
        <path
          d="M11 21C13.5 14 22.5 14 25 21"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M13 17C16 12.5 20 12.5 23 17"
          stroke="var(--gold)"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <circle cx="18" cy="23.5" r="1.4" fill="var(--tomato)" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-serif text-xl md:text-2xl font-medium tracking-[0.04em]">
          Pastalicious
        </span>
        {!compact && (
          <span className="mt-0.5 font-sans text-[10px] uppercase tracking-[0.26em] text-gold">
            Pasta Atelier
          </span>
        )}
      </span>
    </span>
  );
}
