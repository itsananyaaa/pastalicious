import type { ImageRef } from '@/data/types';
import { ResponsiveImage } from './ResponsiveImage';

interface CircleDishProps {
  imageRef: ImageRef;
  alt: string;
  sizeClass?: string;
  priority?: boolean;
  selected?: boolean;
  className?: string;
}

export function CircleDish({
  imageRef,
  alt,
  sizeClass = 'w-24 h-24',
  priority = false,
  selected = false,
  className = '',
}: CircleDishProps) {
  return (
    <div
      className={[
        'relative rounded-full overflow-hidden shadow-plate transition-transform duration-700 ease-atelier',
        selected ? 'ring-2 ring-gold ring-offset-2 ring-offset-wine' : '',
        sizeClass,
        className,
      ].join(' ')}
    >
      <ResponsiveImage
        imageRef={imageRef}
        alt={alt}
        priority={priority}
        sizes="(max-width: 768px) 32vw, 22vw"
        className="h-full w-full rounded-full"
        imgClassName="h-full w-full rounded-full object-cover"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-ivory/25"
      />
    </div>
  );
}
