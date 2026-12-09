import type { CSSProperties, ImgHTMLAttributes } from 'react';
import type { ImageRef } from '@/data/types';
import { getMediaAsset } from '@/lib/selectors';

interface ResponsiveImageProps {
  imageRef: ImageRef;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  decorative?: boolean;
  className?: string;
  imgClassName?: string;
  style?: CSSProperties;
}

function withBase(url: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return url.startsWith('/') ? `${base}${url.slice(1)}` : url;
}

function buildSrcSet(map?: { 480?: string; 960?: string; 1600?: string; 2400?: string }): string | undefined {
  if (!map) return undefined;
  const entries: string[] = [];
  if (map[480]) entries.push(`${withBase(map[480])} 480w`);
  if (map[960]) entries.push(`${withBase(map[960])} 960w`);
  if (map[1600]) entries.push(`${withBase(map[1600])} 1600w`);
  if (map[2400]) entries.push(`${withBase(map[2400])} 2400w`);
  return entries.length > 0 ? entries.join(', ') : undefined;
}

export function ResponsiveImage({
  imageRef,
  alt,
  sizes = '(max-width: 768px) 100vw, 50vw',
  priority = false,
  decorative = false,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  style,
}: ResponsiveImageProps) {
  const asset = getMediaAsset(imageRef);
  const resolvedAlt = decorative ? '' : (alt ?? asset.alt);
  const avifSet = buildSrcSet(asset.avifSrcSet);
  const webpSet = buildSrcSet(asset.srcSet);

  const focalPosition = `${Math.round(asset.focalPoint.x * 100)}% ${Math.round(asset.focalPoint.y * 100)}%`;

  if (!asset.defaultSrc) {
    return (
      <div
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : resolvedAlt}
        aria-hidden={decorative ? true : undefined}
        className={[
          'relative overflow-hidden bg-cherry/35',
          className,
        ].join(' ')}
        style={{
          aspectRatio: `${asset.width} / ${asset.height}`,
          backgroundImage: asset.lqip ? `url("${asset.lqip}")` : undefined,
          backgroundSize: 'cover',
          ...style,
        }}
      />
    );
  }

  return (
    <picture className={['block overflow-hidden', className].join(' ')} style={style}>
      {avifSet && <source type="image/avif" srcSet={avifSet} sizes={sizes} />}
      {webpSet && <source type="image/webp" srcSet={webpSet} sizes={sizes} />}
      <img
        src={withBase(asset.defaultSrc)}
        alt={resolvedAlt}
        width={asset.width}
        height={asset.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        {...((priority ? { fetchpriority: 'high' } : {}) as ImgHTMLAttributes<HTMLImageElement>)}
        aria-hidden={decorative ? true : undefined}
        className={imgClassName}
        style={{
          objectPosition: focalPosition,
          backgroundImage: asset.lqip ? `url("${asset.lqip}")` : undefined,
          backgroundSize: 'cover',
        }}
      />
    </picture>
  );
}
