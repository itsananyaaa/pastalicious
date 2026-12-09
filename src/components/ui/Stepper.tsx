import { Minus, Plus } from 'lucide-react';

interface StepperProps {
  value: number;
  min?: number;
  max?: number;
  onIncrement: () => void;
  onDecrement: () => void;
  label: string;
  surface?: 'dark' | 'light';
}

export function Stepper({
  value,
  min = 0,
  max = 99,
  onIncrement,
  onDecrement,
  label,
  surface = 'light',
}: StepperProps) {
  const borderClass =
    surface === 'dark'
      ? 'border-[var(--border-gold-strong)] text-ivory'
      : 'border-[var(--border-dark-subtle)] text-espresso bg-ivory';

  return (
    <div
      className={[
        'inline-flex items-center rounded-sm border',
        borderClass,
      ].join(' ')}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={onDecrement}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
        className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-gold/15 disabled:opacity-40 cursor-pointer"
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span
        className="min-w-[2.25rem] px-2 text-center font-sans text-sm font-medium tabular-nums"
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
        className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-gold/15 disabled:opacity-40 cursor-pointer"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
