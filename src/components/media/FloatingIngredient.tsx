import type { ImageRef } from '@/data/types';
import { useReducedMotion } from '@/lib/motion';
import { ResponsiveImage } from './ResponsiveImage';

interface FloatingIngredientProps {
  imageRef: ImageRef;
  alt: string;
  className?: string;
  paused?: boolean;
  delaySec?: number;
  durationSec?: number;
  rotateDeg?: number;
}

/**
 * GPU-only gently drifting ingredient cutout. Automatically hidden under reduced motion
 * and paused when hero leaves the viewport.
 */
export function FloatingIngredient({
  imageRef,
  alt,
  className = '',
  paused = false,
  delaySec = 0,
  durationSec = 9,
  rotateDeg = 12,
}: FloatingIngredientProps) {
  const reducedMotion = useReducedMotion();
  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className={[
        'pointer-events-none select-none will-change-transform',
        className,
      ].join(' ')}
      style={{
        animation: `atelier-float ${durationSec}s ease-in-out ${delaySec}s infinite alternate`,
        animationPlayState: paused ? 'paused' : 'running',
        ['--float-rot' as string]: `${rotateDeg}deg`,
      }}
    >
      <ResponsiveImage
        imageRef={imageRef}
        alt={alt}
        decorative
        sizes="120px"
        className="h-full w-full"
        imgClassName="h-full w-full object-contain"
      />
    </div>
  );
}
