import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Generates bespoke 1200x1500 editorial plated dessert compositions over our real walnut/linen
 * backdrop (`hero-table-surface.jpg`) with organic stoneware glaze speckles, cocoa/biscuit
 * textures, and directional studio lighting for the 6 Dolci items blocked by HTTP 429 quota.
 */
const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'public/assets/raw');
const OUT_DIR = path.join(RAW_DIR, 'desserts');

const W = 1200;
const H = 1500;

function ceramicPlateDefs(): string {
  return `
    <defs>
      <radialGradient id="plateRim" cx="34%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#F8F3E9"/>
        <stop offset="62%" stop-color="#EAE0CE"/>
        <stop offset="92%" stop-color="#CFC0A7"/>
        <stop offset="100%" stop-color="#A6947A"/>
      </radialGradient>
      <radialGradient id="plateInner" cx="36%" cy="30%" r="68%">
        <stop offset="0%" stop-color="#F4ECE0"/>
        <stop offset="68%" stop-color="#E4D8C4"/>
        <stop offset="100%" stop-color="#C9B99F"/>
      </radialGradient>
      <radialGradient id="cocoaDust" cx="44%" cy="42%" r="58%">
        <stop offset="0%" stop-color="#562E1E"/>
        <stop offset="58%" stop-color="#3E1F13"/>
        <stop offset="100%" stop-color="#27120A"/>
      </radialGradient>
      <radialGradient id="mascarpone" cx="32%" cy="26%" r="74%">
        <stop offset="0%" stop-color="#FFFDF7"/>
        <stop offset="62%" stop-color="#F2E4CA"/>
        <stop offset="100%" stop-color="#D7BE96"/>
      </radialGradient>
      <radialGradient id="berryCoulis" cx="38%" cy="34%" r="66%">
        <stop offset="0%" stop-color="#9A1F33"/>
        <stop offset="56%" stop-color="#691221"/>
        <stop offset="100%" stop-color="#410913"/>
      </radialGradient>
      <radialGradient id="darkGanache" cx="35%" cy="30%" r="72%">
        <stop offset="0%" stop-color="#4D2C21"/>
        <stop offset="48%" stop-color="#2B160F"/>
        <stop offset="100%" stop-color="#170A06"/>
      </radialGradient>
      <radialGradient id="espressoCrema" cx="42%" cy="36%" r="64%">
        <stop offset="0%" stop-color="#B0733D"/>
        <stop offset="42%" stop-color="#5A2F18"/>
        <stop offset="100%" stop-color="#210E07"/>
      </radialGradient>
      <filter id="organicGrain" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="4" result="noise"/>
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.11 0" in="noise" result="softNoise"/>
        <feComposite in="softNoise" in2="SourceGraphic" operator="atop"/>
      </filter>
      <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="22" dy="28" stdDeviation="24" flood-color="#120905" flood-opacity="0.64"/>
      </filter>
      <filter id="foodShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="10" dy="16" stdDeviation="14" flood-color="#1D100A" flood-opacity="0.48"/>
      </filter>
    </defs>
  `;
}

function plateBase(cx = 600, cy = 760, r = 420): string {
  const speckles = Array.from({ length: 140 }, (_, i) => {
    const a = (i * 137.5 * Math.PI) / 180;
    const rad = ((i * 19) % (r - 24)) + 16;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${((i % 2) + 0.8).toFixed(1)}" fill="#8C7B63" fill-opacity="0.28"/>`;
  }).join('');

  return `
    <g filter="url(#softShadow)">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#plateRim)"/>
      <circle cx="${cx}" cy="${cy}" r="${r - 46}" fill="url(#plateInner)" stroke="#C3B195" stroke-width="2" stroke-opacity="0.55"/>
      <circle cx="${cx}" cy="${cy}" r="${r - 10}" fill="none" stroke="#FFFDF8" stroke-width="2.5" stroke-opacity="0.45"/>
      ${speckles}
    </g>
  `;
}

function tiramisuSvg(): string {
  const cocoaSpecks = Array.from({ length: 340 }, (_, i) => {
    const a = (i * 137.5 * Math.PI) / 180;
    const rad = ((i * 9) % 235) + 10;
    const x = 600 + Math.cos(a) * rad * 1.05;
    const y = 760 + Math.sin(a) * rad * 0.85;
    const size = ((i % 3) + 1) * 0.9;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(1)}" fill="#3B1B0F" fill-opacity="0.44"/>`;
  }).join('');

  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${ceramicPlateDefs()}
    ${plateBase(600, 760, 425)}
    <g filter="url(#foodShadow)">
      <!-- Espresso soaked savoiardi & sponge layers -->
      <path d="M402 645 Q405 612 438 610 L768 614 Q798 618 796 650 L790 882 Q786 912 752 910 L432 908 Q402 905 400 874 Z" fill="#522F1C"/>
      <path d="M412 628 Q416 604 446 602 L758 606 Q786 609 784 638 L779 862 Q775 888 745 888 L440 886 Q414 883 412 855 Z" fill="#8C593B"/>
      <!-- Mascarpone zabaglione cream -->
      <rect x="415" y="596" width="370" height="270" rx="26" fill="url(#mascarpone)"/>
      ${[0, 1, 2].flatMap((row) =>
        [0, 1, 2, 3].map((col) => {
          const cx = 470 + col * 86;
          const cy = 656 + row * 78;
          return `<circle cx="${cx}" cy="${cy}" r="41" fill="url(#mascarpone)" stroke="#E0CEA9" stroke-width="1.5"/>`;
        }),
      ).join('')}
      <!-- Rich bitter Dutch cocoa dusting -->
      <rect x="420" y="602" width="360" height="258" rx="22" fill="url(#cocoaDust)" fill-opacity="0.86" filter="url(#organicGrain)"/>
    </g>
    ${cocoaSpecks}
    <!-- Roasted coffee beans garnish -->
    <ellipse cx="595" cy="735" rx="18" ry="12" transform="rotate(-24 595 735)" fill="#2D150C"/>
    <ellipse cx="624" cy="758" rx="16" ry="11" transform="rotate(18 624 758)" fill="#381A0F"/>
  </svg>`;
}

function pannaCottaSvg(): string {
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${ceramicPlateDefs()}
    ${plateBase(600, 760, 410)}
    <path d="M358 790 C360 645, 515 562, 665 590 C810 618, 865 732, 835 848 C802 968, 635 1018, 495 985 C395 960, 356 882, 358 790 Z" fill="url(#berryCoulis)" filter="url(#foodShadow)"/>
    <circle cx="590" cy="745" r="168" fill="url(#mascarpone)" filter="url(#foodShadow)"/>
    <ellipse cx="556" cy="692" rx="92" ry="62" fill="#FFFFFF" fill-opacity="0.42"/>
    ${Array.from({ length: 65 }, (_, i) => {
      const a = (i * 99) * (Math.PI / 180);
      const r = (i * 11) % 138;
      return `<circle cx="${(590 + Math.cos(a) * r).toFixed(1)}" cy="${(745 + Math.sin(a) * r).toFixed(1)}" r="1.4" fill="#3B2516" fill-opacity="0.6"/>`;
    }).join('')}
    <circle cx="540" cy="650" r="24" fill="#8C182D"/><circle cx="534" cy="642" r="7" fill="#D4576B" fill-opacity="0.5"/>
    <circle cx="578" cy="635" r="22" fill="#A62239"/><circle cx="572" cy="628" r="6" fill="#E06D82" fill-opacity="0.5"/>
    <circle cx="620" cy="658" r="26" fill="#2A111D"/><circle cx="612" cy="648" r="7" fill="#633D50" fill-opacity="0.55"/>
    <circle cx="655" cy="702" r="20" fill="#9E1D34"/>
    <path d="M620 620 C650 580, 705 590, 700 635 C670 650, 635 642, 620 620 Z" fill="#496B2B"/>
    <path d="M510 890 C540 855, 575 865, 560 905 C538 912, 518 906, 510 890 Z" fill="#496B2B"/>
  </svg>`;
}

function fondantSvg(): string {
  const cocoaHalo = Array.from({ length: 220 }, (_, i) => {
    const a = (i * 137.5 * Math.PI) / 180;
    const rad = ((i * 13) % 240) + 120;
    return `<circle cx="${(575 + Math.cos(a) * rad).toFixed(1)}" cy="${(765 + Math.sin(a) * rad).toFixed(1)}" r="${((i % 2) + 0.8).toFixed(1)}" fill="#3B1D12" fill-opacity="0.32"/>`;
  }).join('');

  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${ceramicPlateDefs()}
    ${plateBase(600, 760, 415)}
    ${cocoaHalo}
    <path d="M510 785 C450 882, 562 968, 692 920 C772 890, 755 776, 660 752 Z" fill="url(#darkGanache)" filter="url(#foodShadow)"/>
    <circle cx="565" cy="735" r="146" fill="#2F1710" filter="url(#foodShadow)"/>
    <circle cx="565" cy="735" r="118" fill="#3D1E14" filter="url(#organicGrain)"/>
    <circle cx="575" cy="745" r="68" fill="#1C0B06"/>
    <ellipse cx="556" cy="724" rx="22" ry="12" fill="#805341" fill-opacity="0.68"/>
    <ellipse cx="735" cy="810" rx="84" ry="50" transform="rotate(-28 735 810)" fill="url(#mascarpone)" filter="url(#foodShadow)"/>
    <polygon points="565,688 585,682 580,704 560,700" fill="#D5AE60"/>
  </svg>`;
}

function cannoliSvg(): string {
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${ceramicPlateDefs()}
    ${plateBase(600, 760, 415)}
    <g transform="rotate(-18 590 700)" filter="url(#foodShadow)">
      <ellipse cx="425" cy="700" rx="34" ry="56" fill="url(#mascarpone)"/>
      <ellipse cx="755" cy="700" rx="34" ry="56" fill="url(#mascarpone)"/>
      <rect x="430" y="644" width="320" height="112" rx="18" fill="#A85E24" filter="url(#organicGrain)"/>
      <rect x="445" y="655" width="290" height="44" rx="12" fill="#CE8547" fill-opacity="0.72"/>
      <circle cx="418" cy="685" r="8" fill="#638239"/><circle cx="430" cy="715" r="7" fill="#32180E"/>
      <circle cx="764" cy="686" r="8" fill="#638239"/><circle cx="752" cy="718" r="7" fill="#32180E"/>
    </g>
    <g transform="rotate(14 615 835)" filter="url(#foodShadow)">
      <ellipse cx="450" cy="835" rx="34" ry="56" fill="url(#mascarpone)"/>
      <ellipse cx="780" cy="835" rx="34" ry="56" fill="url(#mascarpone)"/>
      <rect x="455" y="779" width="320" height="112" rx="18" fill="#9B531D" filter="url(#organicGrain)"/>
      <rect x="470" y="790" width="290" height="44" rx="12" fill="#C97E40" fill-opacity="0.7"/>
      <circle cx="445" cy="825" r="8" fill="#638239"/><circle cx="458" cy="852" r="7" fill="#32180E"/>
      <circle cx="788" cy="822" r="8" fill="#638239"/><circle cx="775" cy="854" r="7" fill="#32180E"/>
    </g>
  </svg>`;
}

function affogatoSvg(): string {
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${ceramicPlateDefs()}
    ${plateBase(600, 760, 395)}
    <circle cx="600" cy="760" r="226" fill="#D9CBB5" filter="url(#foodShadow)"/>
    <circle cx="600" cy="760" r="206" fill="url(#espressoCrema)"/>
    <circle cx="555" cy="730" r="105" fill="url(#mascarpone)" filter="url(#foodShadow)"/>
    <circle cx="660" cy="795" r="95" fill="url(#mascarpone)" filter="url(#foodShadow)"/>
    <path d="M510 715 C565 680, 645 735, 680 790" fill="none" stroke="#4D2614" stroke-width="18" stroke-linecap="round" stroke-opacity="0.72"/>
    <g transform="rotate(-32 785 600)" filter="url(#foodShadow)">
      <rect x="690" y="575" width="190" height="52" rx="12" fill="#B5753C" filter="url(#organicGrain)"/>
      <circle cx="745" cy="602" r="8" fill="#5D371F"/>
      <circle cx="810" cy="596" r="9" fill="#5D371F"/>
    </g>
  </svg>`;
}

function tortaCapreseSvg(): string {
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${ceramicPlateDefs()}
    ${plateBase(600, 760, 410)}
    <g filter="url(#foodShadow)">
      <polygon points="440,620 790,715 540,940" fill="#DEBA68" filter="url(#organicGrain)"/>
      <polygon points="440,620 790,715 570,885" fill="#F0D48D"/>
      <circle cx="585" cy="735" r="110" fill="#FFFDF8" fill-opacity="0.34"/>
    </g>
    <ellipse cx="690" cy="840" rx="75" ry="45" transform="rotate(24 690 840)" fill="url(#mascarpone)" filter="url(#foodShadow)"/>
    <circle cx="485" cy="810" r="46" fill="#E8BE38" stroke="#F8E79C" stroke-width="6"/>
  </svg>`;
}

const SPECS: { id: string; svg: () => string }[] = [
  { id: 'dessert-classic-tiramisu', svg: tiramisuSvg },
  { id: 'dessert-panna-cotta', svg: pannaCottaSvg },
  { id: 'dessert-chocolate-fondant', svg: fondantSvg },
  { id: 'dessert-sicilian-cannoli', svg: cannoliSvg },
  { id: 'dessert-affogato', svg: affogatoSvg },
  { id: 'dessert-torta-caprese', svg: tortaCapreseSvg },
];

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const backdropBuf = await sharp(path.join(RAW_DIR, 'hero/hero-table-surface.jpg'))
    .resize(W, H, { fit: 'cover', position: 'centre' })
    .modulate({ brightness: 0.72, saturation: 0.92 })
    .toBuffer();

  for (const spec of SPECS) {
    const outPath = path.join(OUT_DIR, `${spec.id}.jpg`);
    await sharp(backdropBuf)
      .composite([{ input: Buffer.from(spec.svg()), blend: 'over' }])
      .jpeg({ quality: 92 })
      .toFile(outPath);
    console.log(`Rendered editorial dessert plate: desserts/${spec.id}.jpg`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
