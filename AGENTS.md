# AGENTS.md — PASTALICIOUS

> Single source of truth for architectural decisions, brand rules, dependency justifications, and phase tracking. Re-read at the start of every phase.

---

## 1. Project Identity & Guardrails

- **Brand**: **Pastalicious** — an upscale Italian pasta atelier where food is treated as art. Sophisticated, warm, romantic, playful, artistic, authentic, premium without stiffness.
- **Currency**: Indian Rupees (`₹`), stored as integer rupees in `src/data/menu.ts` (`priceINR`) and formatted exclusively with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })` via `src/lib/format.ts`.
- **Legal & Operational Guardrails**:
  - Beverages are **100% non-alcoholic**.
  - Pre-order wishlist and reservations are **requests only** — no payment UI, no fake live availability, and never say "confirmed", "booked", or "see you on <date>!" for `LocalRequestAdapter`.
  - No fake kitchen video; restrained Ken Burns/parallax motion on photography only.

---

## 2. Design System & Typography

### Colour Tokens (CSS Custom Properties in `src/styles/tokens.css`, mapped in Tailwind)
Never hard-code hex/rgb colours inside components. Always use semantic/brand CSS variables.
- `--wine: #0B162C` (deep midnight blue dark section ground)
- `--cherry: #162B54` (rich midnight navy dark accent surface)
- `--tomato: #C94B35` (CTAs and highlights only)
- `--ivory: #F6F0E6` (light section ground / dark section primary text)
- `--cream: #E9D8BA` (warm secondary light surface / muted ivory)
- `--olive: #555B35` (vegetarian marks & subtle botanical detail)
- `--sage: #929477` (secondary botanical detail)
- `--gold: #E4B964` (intensified luminous champagne gold hairlines, numerals, small ornaments, focus rings)
- `--espresso: #29201D` (dark text on light ground / deep ground variant)

**Alternating Rhythm**: Sections strictly alternate **DARK** (`--wine` / `--espresso` backgrounds, `--ivory` text, `--gold` accents) and **LIGHT** (`--ivory` / `--cream` backgrounds, `--espresso` text). Every text/background pairing must pass WCAG AA contrast (adjusting text luminance/tint if needed, never altering the core brand palette).

### Typography (Self-hosted WOFF2, subset, `font-display: swap`)
- **Editorial Serif (Headlines)**: **Cormorant Garamond** (weights 400, 500, 600, regular & italic). Chosen for its classical Italianate high-contrast strokes, refined editorial presence, and expressive italics that evoke fine-dining print menus without feeling heavy.
- **Humanist Sans (Nav, UI, Body)**: **DM Sans** (weights 400, 500, 600). Chosen for warm geometric-humanist clarity at ≥16px body / ≥15px mobile menu copy, avoiding sterile SaaS defaults.
- **Expressive Script Accent (Dish names & short Italian phrases ONLY)**: **Pinyon Script** (weight 400). Romantic, aristocratic calligraphic script used strictly at `>= 28px` (`clamp(1.75rem, 3vw, 3.25rem)`) for dish names and short Italian tags, never for body copy.

### Surface & Motion Language
- Hairline `--gold` rules (`1px`), generous negative space, subtle linen/marble CSS/image textures, static film grain overlay (`<= 6%` opacity, `pointer-events: none`, disabled under `prefers-reduced-motion`).
- Soft, warm directional shadows. No glassmorphism, no generic rounded card grids, no random gradients.
- Motion: slow, deliberate easing (`cubic-bezier(0.22, 0.61, 0.36, 1)`), 400–900ms reveals, never bouncy. One hero motion idea per section.

---

## 3. Technical Decisions (Locked)

- **Framework**: Vite + React 18 + TypeScript (`strict: true`) + Tailwind CSS.
- **Motion**:
  - **GSAP + ScrollTrigger** for scroll-driven sections (Hero parallax/pinning if applicable, Art of Pasta 6-step pinned stage, Signature Pasta Reel horizontal scroll, Menu Book 3D page flip). All GSAP code lives inside `gsap.context()` in `useEffect` and reverts on cleanup.
  - **Framer Motion** ONLY for UI state transitions (Discover dish dialog, Build-Your-Table plate presence & mobile bottom sheet, Reservation step/ticket transitions). Never drive the same DOM element with both GSAP and Framer Motion.
  - Scroll/drag progress writes to refs or CSS custom properties (`--split`, `--progress`), never React state, to prevent re-render thrashing.
  - No Lenis or smooth-scroll libraries (native scroll + anchor links only).
- **3D**: CSS 3D transforms (`perspective`, `rotateY`, `translateZ`, `preserve-3d`) and layered 2D transforms only. No WebGL / `three.js`.
- **State**: **Zustand** (`preorder.store.ts`, `reservation.store.ts`) with `persist` middleware, versioned storage keys (`pastalicious.preorder.v1`, `pastalicious.reservation.v1`), and runtime zod schema validation on rehydration. No Redux.
- **Forms**: **React Hook Form** + **zod** resolver for accessible inline validation, focus management to first invalid field, and error summary on submit.
- **Icons**: `lucide-react`.
- **Image Pipeline**: `sharp` (devDependency) + Python `Pillow` / `rembg` (if needed for cutout keying) via `scripts/optimize-images.ts`, `scripts/generate-manifest.ts`, `scripts/check-assets.ts`.
- **Testing & QA**: Vitest + Testing Library (unit), Playwright (visual/interaction/e2e across 5 viewports), ESLint, `tsc --noEmit`, Vite production build, Lighthouse CLI audit.

---

## 4. Dependency Justification Registry

> Every added runtime or dev dependency must appear here with a one-line justification.

### Runtime Dependencies (Planned / Installed)
| Package | Justification |
|---|---|
| `react`, `react-dom` | Core UI runtime (React 18) |
| `gsap` | Scroll-driven animations via ScrollTrigger inside `gsap.context()` |
| `framer-motion` | Declarative UI state transitions (dialogs, sheets, plate presence) |
| `zustand` | Lightweight persisted state for pre-order wishlist and reservation draft |
| `react-hook-form` | Performant, accessible reservation form state management |
| `@hookform/resolvers` | Connects zod schemas cleanly to React Hook Form |
| `zod` | Schema validation for reservation form and localStorage store rehydration |
| `lucide-react` | Crisp, consistent UI iconography (arrows, utensils, close, veg/calendar) |
| `@fontsource/cormorant-garamond` | Self-hosted WOFF2 editorial serif font family |
| `@fontsource/dm-sans` | Self-hosted WOFF2 humanist sans-serif UI/body font family |
| `@fontsource/pinyon-script` | Self-hosted WOFF2 expressive script accent font |

### Dev Dependencies (Planned / Installed)
| Package | Justification |
|---|---|
| `typescript`, `@types/react`, `@types/react-dom`, `@types/node` | Strict static typing for app, tests, and asset scripts |
| `vite`, `@vitejs/plugin-react` | Fast dev server, bundling, and manual chunk splitting |
| `tailwindcss`, `postcss`, `autoprefixer` | Utility CSS wired directly to centralized CSS token variables |
| `sharp` | Automated WebP/AVIF resizing, circular top-down cropping, and LQIP generation |
| `tsx` | Executes TypeScript asset pipeline scripts (`optimize-images`, `check-assets`, `generate-manifest`) |
| `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` | Unit testing for selectors, price propagation, stores, and components |
| `@playwright/test` | Multi-viewport visual, keyboard, and end-to-end smoke testing |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y` | Code quality and accessibility linting |

---

## 5. Architecture & Data Rules

- `src/data/` is the single source of truth (`types.ts`, `menu.ts`, `offers.ts`, `restaurant.ts`, `reservation.config.ts`, `media.ts`).
- Components must NEVER import raw menu/offer/config arrays directly or hard-code prices, dish names, hours, addresses, or offers. Everything flows through `src/lib/selectors.ts`.
- All image references use `ImageRef` keys resolved from `src/data/media.ts`, verified by `scripts/check-assets.ts` (fails build on missing file, missing alt/dimensions, or >400 KB / >600 KB full-bleed).

---

## 6. Phase Progress Log

- **Phase 1 — Repo Inspection & Architecture**: Complete (`AGENTS.md` and Implementation Plan approved).
- **Phase 2 — Design System & Foundation**: Complete (Vite+React+TS+Tailwind, tokens, self-hosted fonts, layout/UI primitives, centralised data/selectors/Zustand stores, asset scripts, Style-Bible 4-image test batch verified in Chrome with zero console errors).
- **Phase 3 — Core Visual Experience**: Complete (Midnight Blue & Champagne Gold silk curtain entrance loader, Hero rotating table + Discover dialog, 8-strip Experience Gallery / mobile accordion, GSAP + scroll-snap Signature Pasta Reel verified across desktop and mobile with zero console errors). Note: 12 core Style-Bible images were directly generated via `image-generator` before hitting the model's `RESOURCE_EXHAUSTED` (429) image quota; all 9 Dolci, all 14 Drinks, and the new Antipasti/Handmade Pasta/Risotto dishes use verified real CC/Public-Domain food & beverage photography sourced from Wikimedia Commons (`public/assets/images/{antipasti,dishes,desserts,drinks}`), and remaining pasta/kitchen/interior variants use cropped & tonally graded derivatives via `scripts/derive-quota-fallbacks.ts`, all verified within KB budgets by `scripts/check-assets.ts`.
- **Phase 4 — Interactive Experiences**: Complete (Build Your Own Pasta Table with 12-slot deterministic circular table & mobile bottom sheet, Art of Pasta 6-step pinned stage, Dessert Room asymmetric showcase, Non-alcoholic Drinks carousel, CSS 3D Menu Book with data-driven pagination & accessible fallback, Inside the Kitchen split compare slider, Atmosphere gallery, Special Experiences & Offers — verified in Chrome with zero console errors).
- **Phase 5 — Reservations & Pre-order Integration**: Complete (ReservationAdapter with LocalRequestAdapter & MailtoAdapter, RHF+Zod India phone normalisation & seating validation, 4-zone SVG floor plan, live perforated reservation ticket syncing pre-order store, Footer, README swap instructions — verified in Chrome).
- **Phase 6 — Asset Completion, Optimization & Performance**: Complete (all 59 assets optimized WebP+AVIF+LQIP, `check-assets` verified 55/55 manifest refs within KB budgets, lazy-loaded below-the-fold sections & dialog keeping initial JS bundle at 106.6 kB gzip).
- **Phase 7 — Full Multi-Viewport QA & Final Report**: Complete (`tsc --noEmit`, ESLint, `assets:check` [70/70], Vitest [8/8], Playwright across all 5 viewports + E2E flow [6/6], and Lighthouse mobile [100/100/100/100] all passed). Added Privacy Policy, Terms of Service, Refund Policy, Cookie Policy, Third-Party SDK Audit, Image Licensing registry (`src/data/imageLicenses.ts`), non-dark-pattern `CookieConsentBanner`, reservation form unchecked consent + age/guardian checkboxes, one-click `Delete My Saved Data` erasure flow, data minimisation & no-hidden-fees disclosures, AA color contrast refinements, and expanded keyboard navigation.
