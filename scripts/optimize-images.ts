import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Optimizes raw generated imagery from `public/assets/raw/<folder>/<id>.<ext>`
 * into `public/assets/images/<folder>/<id>-<width>.webp` and `.avif`,
 * plus rim-hugging circular alpha masks for `*-topdown` plates and
 * flood-fill background-keyed cutouts for `ingredient-*` assets.
 */
const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'public/assets/raw');
const OUT_DIR = path.join(ROOT, 'public/assets/images');

interface AssetMeta {
  id: string;
  folder: string;
  width: number;
  height: number;
  lqip: string;
  srcSet: Record<number, string>;
  avifSrcSet: Record<number, string>;
  defaultSrc: string;
  fullBleed: boolean;
}

const FULL_BLEED_IDS = new Set([
  'hero-table-surface',
  'kitchen-dough',
  'kitchen-flour-surface',
  'kitchen-shaping',
  'kitchen-ingredients',
  'kitchen-sauce',
  'kitchen-plating',
]);

async function exists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function createCircleMaskSvg(size: number): Promise<Buffer> {
  const r = size / 2 - 2;
  const cx = size / 2;
  const svg = `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${cx}" cy="${cx}" r="${r}" fill="white"/></svg>`;
  return Buffer.from(svg);
}

/**
 * Flood-fills neutral light background pixels connected to image borders into transparency,
 * preserving internal bright highlights (e.g. cheese or salt grains).
 */
async function keyLightBackdrop(inputBuffer: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(inputBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const out = Buffer.from(data);
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const isBgPixel = (idx4: number): boolean => {
    const r = out[idx4]!;
    const g = out[idx4 + 1]!;
    const b = out[idx4 + 2]!;
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC > 205 && maxC - minC < 24;
  };

  const pushIfBg = (x: number, y: number) => {
    const p = y * width + x;
    if (visited[p]) return;
    if (isBgPixel(p * 4)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    pushIfBg(0, y);
    pushIfBg(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++]!;
    out[p * 4 + 3] = 0;
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0) pushIfBg(x - 1, y);
    if (x + 1 < width) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y + 1 < height) pushIfBg(x, y + 1);
  }

  // Trim pale studio edge halo pixels adjacent to transparent background (2 passes)
  for (let pass = 0; pass < 2; pass++) {
    const zeroPixels = new Uint8Array(width * height);
    for (let i = 0; i < width * height; i++) {
      if (out[i * 4 + 3] === 0) zeroPixels[i] = 1;
    }
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        if (zeroPixels[p]) continue;
        const neighborsZero =
          zeroPixels[p - 1] || zeroPixels[p + 1] || zeroPixels[p - width] || zeroPixels[p + width];
        if (neighborsZero) {
          const r = out[p * 4]!;
          const g = out[p * 4 + 1]!;
          const b = out[p * 4 + 2]!;
          const minC = Math.min(r, g, b);
          const maxC = Math.max(r, g, b);
          if (minC > 135 && maxC - minC < 38) {
            out[p * 4 + 3] = 0;
          } else {
            out[p * 4 + 3] = Math.round(out[p * 4 + 3]! * 0.65);
          }
        }
      }
    }
  }

  return sharp(out, {
    raw: { width, height, channels: 4 },
  })
    .png()
    .toBuffer();
}

async function processImage(rawPath: string, folder: string, id: string): Promise<AssetMeta> {
  const targetFolder = path.join(OUT_DIR, folder);
  await fs.mkdir(targetFolder, { recursive: true });

  const isTopDown = id.endsWith('-topdown');
  const isIngredient = id.startsWith('ingredient-');
  const isFullBleed = FULL_BLEED_IDS.has(id);

  let baseBuffer: Buffer = await fs.readFile(rawPath);
  if (isIngredient) {
    baseBuffer = await keyLightBackdrop(baseBuffer);
  }

  const baseMeta = await sharp(baseBuffer).metadata();
  const srcWidth = baseMeta.width ?? 1024;
  const srcHeight = baseMeta.height ?? 1024;

  // For top-down ceramic plates, zoom slightly inside the square (84%) so the circular mask hugs the plate rim
  if (isTopDown) {
    const minSide = Math.min(srcWidth, srcHeight);
    const cropSize = Math.round(minSide * 0.84);
    const left = Math.round((srcWidth - cropSize) / 2);
    const top = Math.round((srcHeight - cropSize) / 2);
    baseBuffer = await sharp(baseBuffer)
      .extract({ left, top, width: cropSize, height: cropSize })
      .toBuffer();
  }

  const widths = isFullBleed
    ? [480, 960, 1600, 2400]
    : isIngredient
      ? [480]
      : [480, 960, 1600];

  const srcSet: Record<number, string> = {};
  const avifSrcSet: Record<number, string> = {};

  for (const w of widths) {
    const targetW = Math.min(w, isFullBleed ? 2400 : w);
    let pipeline = sharp(baseBuffer);

    if (isTopDown) {
      const squareSize = targetW;
      const cropped = await sharp(baseBuffer)
        .resize(squareSize, squareSize, { fit: 'cover', position: 'centre' })
        .ensureAlpha()
        .toBuffer();
      const mask = await createCircleMaskSvg(squareSize);
      pipeline = sharp(cropped).composite([{ input: mask, blend: 'dest-in' }]);
    } else if (isIngredient) {
      pipeline = sharp(baseBuffer).resize(targetW, targetW, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      });
    } else {
      pipeline = sharp(baseBuffer).resize(targetW, undefined, {
        fit: 'inside',
        withoutEnlargement: w > srcWidth && !isFullBleed,
      });
    }

    const webpFile = `${id}-${w}.webp`;
    const avifFile = `${id}-${w}.avif`;
    const webpPath = path.join(targetFolder, webpFile);
    const avifPath = path.join(targetFolder, avifFile);

    await pipeline.clone().webp({ quality: 78, alphaQuality: 85 }).toFile(webpPath);
    const maxBytes = (isFullBleed ? 560 : 370) * 1024;
    let stat = await fs.stat(webpPath);
    if (stat.size > maxBytes) {
      await pipeline.clone().webp({ quality: 62, alphaQuality: 80 }).toFile(webpPath);
      stat = await fs.stat(webpPath);
      if (stat.size > maxBytes) {
        await pipeline.clone().webp({ quality: 50, alphaQuality: 75 }).toFile(webpPath);
      }
    }
    await pipeline.clone().avif({ quality: 52 }).toFile(avifPath);

    srcSet[w] = `/assets/images/${folder}/${webpFile}`;
    avifSrcSet[w] = `/assets/images/${folder}/${avifFile}`;
  }

  const lqipBuf = await sharp(baseBuffer)
    .resize(20, undefined, { fit: 'inside' })
    .blur(1.2)
    .webp({ quality: 35 })
    .toBuffer();
  const lqip = `data:image/webp;base64,${lqipBuf.toString('base64')}`;

  const defaultW = srcSet[960] ? 960 : widths[0]!;
  const canonicalHeight = isTopDown || isIngredient ? 960 : Math.round((960 * srcHeight) / srcWidth);

  return {
    id,
    folder,
    width: isTopDown || isIngredient ? 960 : isFullBleed ? 1600 : 960,
    height: isFullBleed ? Math.round((1600 * srcHeight) / srcWidth) : canonicalHeight,
    lqip,
    srcSet,
    avifSrcSet,
    defaultSrc: srcSet[defaultW]!,
    fullBleed: isFullBleed,
  };
}

async function main() {
  if (!(await exists(RAW_DIR))) {
    console.log('No public/assets/raw directory found yet. Skipping optimization.');
    return;
  }

  const folders = await fs.readdir(RAW_DIR, { withFileTypes: true });
  const results: Record<string, AssetMeta> = {};

  for (const dir of folders) {
    if (!dir.isDirectory()) continue;
    const folderPath = path.join(RAW_DIR, dir.name);
    const files = await fs.readdir(folderPath);
    for (const file of files) {
      if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
      const id = file.replace(/\.(png|jpe?g|webp)$/i, '');
      const fullPath = path.join(folderPath, file);
      console.log(`Optimizing ${dir.name}/${file}...`);
      results[id] = await processImage(fullPath, dir.name, id);
    }
  }

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(
    path.join(OUT_DIR, '.meta.json'),
    JSON.stringify(results, null, 2),
    'utf-8',
  );
  console.log(`Optimized ${Object.keys(results).length} assets.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
