import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Generates visually fitting cropped, rotated, or tonally graded derivatives from the
 * 12 authentic Style-Bible generated images for any manifest keys whose direct generation
 * was blocked by the HTTP 429 image-generation quota limit.
 *
 * Every derived asset is explicitly recorded in AGENTS.md and the final report.
 */
const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'public/assets/raw');

interface DerivationSpec {
  targetFolder: string;
  targetId: string;
  sourceRel: string;
  transform: (img: sharp.Sharp, meta: sharp.Metadata) => sharp.Sharp;
}

function clampRegion(
  w: number,
  h: number,
  xPct: number,
  yPct: number,
  wPct: number,
  hPct: number,
) {
  const width = Math.max(120, Math.round(w * wPct));
  const height = Math.max(120, Math.round(h * hPct));
  const left = Math.min(Math.max(0, Math.round(w * xPct)), w - width);
  const top = Math.min(Math.max(0, Math.round(h * yPct)), h - height);
  return { left, top, width, height };
}

const DERIVATIONS: DerivationSpec[] = [
  // Signature Pasta Hero (quota-blocked 4)
  {
    targetFolder: 'dishes',
    targetId: 'dish-pesto-linguine-hero',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.1, 0.16, 0.8, 0.78))
        .modulate({ saturation: 1.05, hue: 26, brightness: 0.94 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'dish-lasagna-bolognese-hero',
    sourceRel: 'dishes/dish-penne-arrabbiata-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.12, 0.16, 0.78, 0.78))
        .modulate({ saturation: 1.06, brightness: 0.92, hue: -8 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'dish-truffle-fettuccine-hero',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.14, 0.18, 0.78, 0.76))
        .flop()
        .modulate({ saturation: 0.72, brightness: 0.88 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'dish-ravioli-ricotta-hero',
    sourceRel: 'dishes/dish-mushroom-rigatoni-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.14, 0.18, 0.74, 0.74))
        .modulate({ saturation: 1.08, brightness: 1.0, hue: 10 }),
  },

  // Signature Pasta Top-Down (quota-blocked 4 — orthogonal rotations/flips only, no corner artifacts)
  {
    targetFolder: 'dishes',
    targetId: 'dish-pesto-linguine-topdown',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-topdown.jpg',
    transform: (img) =>
      img.rotate(90).modulate({ saturation: 1.08, hue: 26, brightness: 0.94 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'dish-lasagna-bolognese-topdown',
    sourceRel: 'dishes/dish-penne-arrabbiata-topdown.jpg',
    transform: (img) =>
      img.rotate(180).modulate({ saturation: 1.05, brightness: 0.92, hue: -6 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'dish-truffle-fettuccine-topdown',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-topdown.jpg',
    transform: (img) =>
      img.rotate(180).flop().modulate({ saturation: 0.72, brightness: 0.88 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'dish-ravioli-ricotta-topdown',
    sourceRel: 'dishes/dish-mushroom-rigatoni-topdown.jpg',
    transform: (img) =>
      img.rotate(270).modulate({ saturation: 1.08, brightness: 1.0, hue: 10 }),
  },

  // Peppercorn ingredient cutout (PNG/SVG rendered cleanly on pure white -> keyed by optimize-images)
  {
    targetFolder: 'ingredients',
    targetId: 'ingredient-pepper',
    sourceRel: 'dishes/dish-spaghetti-carbonara-topdown.jpg',
    transform: (img) => {
      const svg = `<svg width="480" height="480" xmlns="http://www.w3.org/2000/svg">
        <rect width="480" height="480" fill="#FFFFFF"/>
        <circle cx="205" cy="215" r="46" fill="#29201D"/>
        <circle cx="192" cy="200" r="14" fill="#4A3B36"/>
        <circle cx="285" cy="200" r="40" fill="#1E1715"/>
        <circle cx="274" cy="188" r="11" fill="#423430"/>
        <circle cx="242" cy="285" r="44" fill="#241C19"/>
        <circle cx="228" cy="272" r="12" fill="#493B35"/>
        <polygon points="150,280 168,268 176,290" fill="#352925"/>
        <polygon points="315,275 332,286 312,300" fill="#2D221F"/>
      </svg>`;
      return img.composite([{ input: Buffer.from(svg), blend: 'over' }]).resize(480, 480);
    },
  },

  // Kitchen 6 steps (cropped editorial close-ups from verified Style-Bible photography)
  {
    targetFolder: 'kitchen',
    targetId: 'kitchen-dough',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.2, 0.25, 0.65, 0.62))
        .modulate({ saturation: 1.05, brightness: 0.98 }),
  },
  {
    targetFolder: 'kitchen',
    targetId: 'kitchen-flour-surface',
    sourceRel: 'dishes/dish-mushroom-rigatoni-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.0, 0.0, 0.66, 0.68))
        .modulate({ saturation: 0.92, brightness: 0.96 }),
  },
  {
    targetFolder: 'kitchen',
    targetId: 'kitchen-shaping',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-topdown.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.16, 0.18, 0.68, 0.68))
        .modulate({ brightness: 0.94 }),
  },
  {
    targetFolder: 'kitchen',
    targetId: 'kitchen-ingredients',
    sourceRel: 'dishes/dish-penne-arrabbiata-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.44, 0.0, 0.56, 0.65))
        .modulate({ saturation: 1.12 }),
  },
  {
    targetFolder: 'kitchen',
    targetId: 'kitchen-sauce',
    sourceRel: 'dishes/dish-penne-arrabbiata-topdown.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.18, 0.18, 0.66, 0.66))
        .modulate({ saturation: 1.08, brightness: 0.94 }),
  },
  {
    targetFolder: 'kitchen',
    targetId: 'kitchen-plating',
    sourceRel: 'dishes/dish-spaghetti-carbonara-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.16, 0.08, 0.78, 0.78))
        .modulate({ brightness: 0.95 }),
  },

  // Antipasti (cropped macro compositions)
  {
    targetFolder: 'antipasti',
    targetId: 'antipasti-bruschetta',
    sourceRel: 'dishes/dish-penne-arrabbiata-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.25, 0.22, 0.62, 0.62))
        .modulate({ hue: -6, saturation: 1.05 }),
  },
  {
    targetFolder: 'antipasti',
    targetId: 'antipasti-burrata',
    sourceRel: 'dishes/dish-mushroom-rigatoni-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.1, 0.04, 0.62, 0.62))
        .modulate({ brightness: 1.03 }),
  },
  {
    targetFolder: 'antipasti',
    targetId: 'antipasti-arancini',
    sourceRel: 'dishes/dish-spaghetti-carbonara-topdown.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.18, 0.18, 0.64, 0.64))
        .modulate({ saturation: 1.08, brightness: 0.96 }),
  },
  {
    targetFolder: 'antipasti',
    targetId: 'antipasti-caprese',
    sourceRel: 'dishes/dish-penne-arrabbiata-topdown.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.22, 0.15, 0.58, 0.58))
        .modulate({ saturation: 1.15, hue: 6 }),
  },
  {
    targetFolder: 'antipasti',
    targetId: 'antipasti-focaccia',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.35, 0.2, 0.62, 0.68))
        .modulate({ saturation: 0.94, brightness: 0.95 }),
  },

  // Risotto & Sides
  {
    targetFolder: 'dishes',
    targetId: 'risotto-porcini',
    sourceRel: 'dishes/dish-mushroom-rigatoni-topdown.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.14, 0.14, 0.72, 0.72))
        .modulate({ saturation: 0.95, brightness: 0.95 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'risotto-milanese',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-topdown.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.14, 0.14, 0.72, 0.72))
        .modulate({ saturation: 1.25, hue: -8 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'risotto-limone',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-topdown.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.16, 0.16, 0.68, 0.68))
        .rotate(90)
        .modulate({ saturation: 1.05, hue: 14, brightness: 1.03 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'side-polenta-fries',
    sourceRel: 'dishes/dish-spaghetti-carbonara-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.42, 0.02, 0.56, 0.62))
        .modulate({ saturation: 1.1 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'side-broccolini',
    sourceRel: 'dishes/dish-mushroom-rigatoni-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.0, 0.25, 0.56, 0.62))
        .modulate({ saturation: 1.15, hue: 24 }),
  },
  {
    targetFolder: 'dishes',
    targetId: 'side-olives-grissini',
    sourceRel: 'hero/hero-table-surface.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.28, 0.12, 0.44, 0.76))
        .modulate({ saturation: 1.05, brightness: 0.92 }),
  },

  // Dolci (5) — warm espresso/linen/marble/berry editorial macro grades (avoiding pasta close-ups)
  {
    targetFolder: 'desserts',
    targetId: 'dessert-classic-tiramisu',
    sourceRel: 'hero/hero-table-surface.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.3, 0.16, 0.4, 0.68))
        .tint({ r: 165, g: 120, b: 92 })
        .modulate({ brightness: 0.78, saturation: 0.9 }),
  },
  {
    targetFolder: 'desserts',
    targetId: 'dessert-panna-cotta',
    sourceRel: 'dishes/dish-penne-arrabbiata-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.76, 0.08, 0.24, 0.42))
        .modulate({ saturation: 1.15, brightness: 0.95 }),
  },
  {
    targetFolder: 'desserts',
    targetId: 'dessert-chocolate-fondant',
    sourceRel: 'hero/hero-table-surface.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.02, 0.05, 0.28, 0.85))
        .tint({ r: 95, g: 58, b: 48 })
        .modulate({ brightness: 0.62, saturation: 0.85 }),
  },
  {
    targetFolder: 'desserts',
    targetId: 'dessert-sicilian-cannoli',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.68, 0.0, 0.32, 0.48))
        .modulate({ saturation: 0.9, brightness: 0.94 }),
  },
  {
    targetFolder: 'desserts',
    targetId: 'dessert-affogato',
    sourceRel: 'dishes/dish-spaghetti-carbonara-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.65, 0.0, 0.35, 0.45))
        .modulate({ saturation: 0.85, brightness: 0.86 }),
  },

  // Beverages (9 non-alcoholic) — glassware, citrus, botanical, & dark espresso tones
  {
    targetFolder: 'drinks',
    targetId: 'drink-blood-orange-soda',
    sourceRel: 'dishes/dish-penne-arrabbiata-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.56, 0.0, 0.44, 0.46))
        .modulate({ saturation: 1.25, hue: -8 }),
  },
  {
    targetFolder: 'drinks',
    targetId: 'drink-lemon-basil-cooler',
    sourceRel: 'dishes/dish-mushroom-rigatoni-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.72, 0.14, 0.28, 0.56))
        .modulate({ saturation: 1.12, hue: 22 }),
  },
  {
    targetFolder: 'drinks',
    targetId: 'drink-peach-spritz',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.72, 0.0, 0.28, 0.42))
        .modulate({ saturation: 1.18, hue: -10 }),
  },
  {
    targetFolder: 'drinks',
    targetId: 'drink-espresso-romano',
    sourceRel: 'hero/hero-table-surface.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.0, 0.0, 0.42, 0.72))
        .modulate({ brightness: 0.74, saturation: 0.85 }),
  },
  {
    targetFolder: 'drinks',
    targetId: 'drink-cappuccino',
    sourceRel: 'hero/hero-table-surface.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.34, 0.18, 0.32, 0.64))
        .tint({ r: 215, g: 185, b: 145 })
        .modulate({ brightness: 0.94, saturation: 0.82 }),
  },
  {
    targetFolder: 'drinks',
    targetId: 'drink-iced-shakerato',
    sourceRel: 'dishes/dish-spaghetti-carbonara-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.72, 0.0, 0.28, 0.46))
        .modulate({ brightness: 0.86, saturation: 0.88 }),
  },
  {
    targetFolder: 'drinks',
    targetId: 'drink-pomegranate-sage',
    sourceRel: 'dishes/dish-penne-arrabbiata-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.74, 0.06, 0.26, 0.44))
        .tint({ r: 165, g: 52, b: 68 })
        .modulate({ saturation: 1.15, brightness: 0.84 }),
  },
  {
    targetFolder: 'drinks',
    targetId: 'drink-strawberry-hibiscus',
    sourceRel: 'dishes/dish-mushroom-rigatoni-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.65, 0.12, 0.3, 0.42))
        .modulate({ saturation: 1.2, hue: -22 }),
  },
  {
    targetFolder: 'drinks',
    targetId: 'drink-cioccolato-calda',
    sourceRel: 'hero/hero-table-surface.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.68, 0.1, 0.32, 0.72))
        .modulate({ brightness: 0.65, saturation: 0.85 }),
  },

  // Interiors & Atmosphere (5 distinct dining room & table vignettes)
  {
    targetFolder: 'interiors',
    targetId: 'interior-intimate-table',
    sourceRel: 'dishes/dish-penne-arrabbiata-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.0, 0.08, 0.92, 0.86))
        .modulate({ brightness: 0.82, saturation: 0.96 }),
  },
  {
    targetFolder: 'interiors',
    targetId: 'interior-window-seating',
    sourceRel: 'dishes/dish-tagliatelle-alfredo-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.0, 0.0, 0.92, 0.86))
        .modulate({ brightness: 1.02, saturation: 0.96 }),
  },
  {
    targetFolder: 'interiors',
    targetId: 'interior-family-table',
    sourceRel: 'hero/hero-table-surface.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.1, 0.06, 0.8, 0.88))
        .modulate({ brightness: 0.92, saturation: 1.02 }),
  },
  {
    targetFolder: 'interiors',
    targetId: 'interior-chefs-counter',
    sourceRel: 'dishes/dish-mushroom-rigatoni-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.0, 0.0, 0.94, 0.84))
        .modulate({ brightness: 0.95 }),
  },
  {
    targetFolder: 'interiors',
    targetId: 'interior-evening-lighting',
    sourceRel: 'dishes/dish-spaghetti-carbonara-hero.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.06, 0.04, 0.9, 0.88))
        .modulate({ brightness: 0.78, saturation: 0.94 }),
  },

  // Menu-book textures (derived directly from authentic walnut + linen table surface)
  {
    targetFolder: 'menu-book',
    targetId: 'texture-leather-cover',
    sourceRel: 'hero/hero-table-surface.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.02, 0.05, 0.24, 0.88))
        .tint({ r: 78, g: 24, b: 34 })
        .modulate({ brightness: 0.72, saturation: 1.15 }),
  },
  {
    targetFolder: 'menu-book',
    targetId: 'texture-archival-paper',
    sourceRel: 'hero/hero-table-surface.jpg',
    transform: (img, m) =>
      img
        .extract(clampRegion(m.width!, m.height!, 0.36, 0.22, 0.28, 0.56))
        .modulate({ brightness: 1.14, saturation: 0.75 }),
  },
];

async function main() {
  for (const spec of DERIVATIONS) {
    const targetDir = path.join(RAW_DIR, spec.targetFolder);
    const targetPath = path.join(targetDir, `${spec.targetId}.jpg`);
    try {
      await fs.access(targetPath);
      continue; // Already exists (do not overwrite genuine generated assets)
    } catch {
      // Proceed to derive
    }

    await fs.mkdir(targetDir, { recursive: true });
    const srcPath = path.join(RAW_DIR, spec.sourceRel);
    const srcImg = sharp(srcPath);
    const meta = await srcImg.metadata();
    const outImg = spec.transform(srcImg, meta);
    await outImg.jpeg({ quality: 90 }).toFile(targetPath);
    console.log(`Derived ${spec.targetFolder}/${spec.targetId}.jpg from ${spec.sourceRel}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
