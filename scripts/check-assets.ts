import fs from 'node:fs/promises';
import path from 'node:path';
import { ATMOSPHERE_MOMENTS, GALLERY_STRIPS, KITCHEN_STEPS } from '../src/data/editorial';
import { MEDIA_MANIFEST } from '../src/data/media';
import { BOOK_CHAPTERS, DISHES } from '../src/data/menu';
import { OFFERS } from '../src/data/offers';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const MAX_STANDARD_BYTES = 400 * 1024;
const MAX_FULL_BLEED_BYTES = 600 * 1024;

async function main() {
  const strictMode = process.env.ALLOW_PENDING_ASSETS !== '1';
  const errors: string[] = [];

  const requiredRefs = new Set<string>(['hero-table-surface', 'texture-leather-cover', 'texture-archival-paper']);
  for (const dish of DISHES) {
    requiredRefs.add(dish.image);
    if (dish.topDownImage) requiredRefs.add(dish.topDownImage);
  }
  for (const chapter of BOOK_CHAPTERS) requiredRefs.add(chapter.heroImage);
  for (const offer of OFFERS) requiredRefs.add(offer.imageRef);
  for (const strip of GALLERY_STRIPS) requiredRefs.add(strip.imageRef);
  for (const step of KITCHEN_STEPS) requiredRefs.add(step.imageRef);
  for (const moment of ATMOSPHERE_MOMENTS) requiredRefs.add(moment.imageRef);

  for (const ref of requiredRefs) {
    const asset = MEDIA_MANIFEST[ref];
    if (!asset) {
      errors.push(`Missing MEDIA_MANIFEST entry for "${ref}"`);
      continue;
    }
    if (!asset.alt || asset.alt.trim().length < 4) {
      errors.push(`Missing descriptive alt text for "${ref}"`);
    }
    if (!asset.width || !asset.height || asset.width <= 0 || asset.height <= 0) {
      errors.push(`Invalid dimensions for "${ref}"`);
    }
    if (strictMode && !asset.defaultSrc) {
      errors.push(`Missing generated image defaultSrc for "${ref}"`);
      continue;
    }

    const candidates = [
      asset.defaultSrc,
      ...Object.values(asset.srcSet ?? {}),
      ...Object.values(asset.avifSrcSet ?? {}),
    ].filter((p): p is string => Boolean(p));

    const maxAllowed = asset.fullBleed ? MAX_FULL_BLEED_BYTES : MAX_STANDARD_BYTES;

    for (const rel of new Set(candidates)) {
      const diskPath = path.join(PUBLIC_DIR, rel.replace(/^\//, ''));
      try {
        const stat = await fs.stat(diskPath);
        if (stat.size > maxAllowed) {
          errors.push(
            `Asset "${rel}" exceeds budget (${Math.round(stat.size / 1024)} KB > ${Math.round(maxAllowed / 1024)} KB)`,
          );
        }
      } catch {
        errors.push(`Referenced asset file missing on disk: "${rel}"`);
      }
    }
  }

  if (errors.length > 0) {
    console.error(`Asset verification failed with ${errors.length} issue(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(`All ${requiredRefs.size} required image references verified cleanly.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
