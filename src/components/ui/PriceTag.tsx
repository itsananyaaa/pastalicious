import { formatINR } from '@/lib/format';

interface PriceTagProps {
  priceINR: number;
  className?: string;
}

export function PriceTag({ priceINR, className = '' }: PriceTagProps) {
  return (
    <span
      className={[
        'font-serif font-medium tabular-nums tracking-tight',
        className,
      ].join(' ')}
      data-testid="price-tag"
    >
      {formatINR(priceINR)}
    </span>
  );
}
