import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'light-primary';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--text-tomato-btn)] text-[var(--text-on-tomato)] border border-[var(--text-tomato-btn)] hover:brightness-110 shadow-warm',
  'light-primary':
    'bg-[var(--text-tomato-btn)] text-[var(--text-on-tomato)] border border-[var(--text-tomato-btn)] hover:brightness-110 shadow-warm',
  secondary:
    'bg-transparent border border-[var(--border-gold-strong)] text-current hover:bg-gold/15',
  ghost:
    'bg-transparent border border-transparent text-current hover:border-[var(--border-gold-subtle)] hover:bg-gold/10',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-4 py-2 text-sm tracking-wide',
  md: 'min-h-[46px] px-6 py-2.5 text-sm tracking-[0.06em] uppercase',
  lg: 'min-h-[52px] px-8 py-3.5 text-sm tracking-[0.08em] uppercase',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className = '', type = 'button', children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={[
        'inline-flex items-center justify-center gap-2.5 rounded-sm font-sans font-medium',
        'transition-all duration-[420ms] ease-atelier cursor-pointer',
        'disabled:opacity-45 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
});
