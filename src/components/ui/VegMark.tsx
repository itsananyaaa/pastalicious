interface VegMarkProps {
  vegetarian: boolean;
  surface?: 'dark' | 'light';
  showLabel?: boolean;
  className?: string;
}

/**
 * Accessible dietary indicator — uses distinct shape + text/aria-label, never colour alone.
 */
export function VegMark({
  vegetarian,
  surface = 'light',
  showLabel = true,
  className = '',
}: VegMarkProps) {
  const label = vegetarian ? 'Vegetarian' : 'Contains meat';
  const boxClass = vegetarian
    ? surface === 'dark'
      ? 'border-[var(--text-sage-on-dark)] text-[var(--text-sage-on-dark)]'
      : 'border-olive text-olive'
    : surface === 'dark'
      ? 'border-tomato text-ivory'
      : 'border-tomato text-tomato';

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 text-xs font-sans tracking-wide',
        surface === 'dark' ? 'text-cream' : 'text-[var(--text-on-light-muted)]',
        className,
      ].join(' ')}
      aria-label={label}
    >
      <span
        className={[
          'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border',
          boxClass,
        ].join(' ')}
        aria-hidden="true"
      >
        {vegetarian ? (
          <span className="h-2 w-2 rounded-full bg-current" />
        ) : (
          <span className="h-0 w-0 border-x-[4px] border-b-[7px] border-x-transparent border-b-current" />
        )}
      </span>
      {showLabel && <span>{vegetarian ? 'Veg' : 'Non-Veg'}</span>}
    </span>
  );
}
