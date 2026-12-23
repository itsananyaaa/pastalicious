# Pastalicious — An Italian Pasta Atelier (Reservation Platform + UI UX Website)

<p align="center">
  <strong>An editorial, interactive single-page Italian pasta atelier & reservation platform built with React 18, TypeScript, Tailwind CSS, GSAP ScrollTrigger, Framer Motion, Zustand, React Hook Form + Zod, and Vercel Serverless Functions.</strong>
</p>

<p align="center">
  <a href="https://pastalicious-alpha.vercel.app"><strong>Live Production Site</strong></a> ·
  <a href="https://github.com/itsananyaaa/pastalicious"><strong>GitHub Repository</strong></a> ·
  <a href="#system-architecture"><strong>Architecture</strong></a> ·
  <a href="#security--privacy-engineering"><strong>Security & Privacy</strong></a> ·
  <a href="#photography-credits--licensing"><strong>Image Credits</strong></a>
</p>

---

## Table of Contents:

1. [Project Vision & Core Features](#project-vision--core-features)
2. [System Architecture & Data Flow](#system-architecture--data-flow)
3. [Design System & Typography Tokens](#design-system--typography-tokens)
4. [Tech Stack & Dependency Registry](#tech-stack--dependency-registry)
5. [Interactive Sections Breakdown (01–13)](#interactive-sections-breakdown-0113)
6. [Folder Structure & Code Map](#folder-structure--code-map)
7. [Build, Asset Pipeline & Testing Suite](#build-asset-pipeline--testing-suite)
8. [Backend API & Vercel Free-Tier Hosting](#backend-api--vercel-free-tier-hosting)
9. [Security & Privacy Engineering](#security--privacy-engineering)
10. [Photography Credits & Licensing](#photography-credits--licensing)
11. [Acknowledgements](#acknowledgements)

---

## Project Vision & Core Features

**Pastalicious** treats artisanal pasta as fine culinary art. Built as a bespoke restaurant web experience rather than a cookie-cutter template, it pairs high-contrast editorial typography and candlelight color palettes with tactile, accessible browser interactions:

- **3-Second Crimson Silk Curtain Entrance**: Pleated CSS-gradient burgundy silk curtain wings (`CurtainLoader`) linger cleanly with a gold progress bar (`1.8s` hold + `1.2s` GPU parting) on compositor layers (`translate3d` + `scaleX`), honoring `prefers-reduced-motion` and allowing immediate entry.
- **Interactive Rotating Chef's Table Hero**: 8 signature dishes orbit a circular linen placemat (`HeroSection`), controllable via pointer drag with momentum inertia, keyboard `←` / `→` arrows, and on-screen buttons, plus a focus-trapped **Discover the Dish** modal.
- **Dynamic Symmetric Build-Your-Table**: Compose an evening pre-order wishlist (`BuildTableSection`) across categories with **Veg Only** filtering and pairing suggestions; `1..12` selected plates auto-center geometrically around the circular placemat with deterministic separation.
- **CSS 3D Scroll-Driven Menu Book**: A perspective leather-bound menu (`MenuBookSection`) waits until cleanly framed inside the viewport below the navbar before opening and flipping chapters (`Antipasti`, `Handmade Pasta`, `Signature Creations`, `Risotto & Sides`, `Dolci`, `Beverages`), paired with an accessible non-scroll printable list.
- **First-Party Reservation Request Engine**: Validates dates, time slots, party sizes, 4 interactive SVG dining room floor-plan zones, normalized Indian mobile numbers (`+91`), optional `30 min` / `15 min` prior SMS arrival reminders, unchecked privacy/age consent checkboxes, and a live downloadable visual PDF reservation ticket — posting to `/api/reservations` with zero online booking fees.
- **Privacy, Legal & Compliance Suite**: Full **Privacy Policy**, **Terms of Service**, **Refund Policy**, **Cookie & Local Storage Policy**, **Third-Party SDK Audit**, **Image Licensing Table**, dark-pattern-free consent banner, and **one-click `Delete My Saved Data`** erasure.

---

## System Architecture & Data Flow

### End-to-End Application Flow

```mermaid
flowchart TD
  User([Guest Visitor]) --> Curtain[CurtainLoader 3s Silk Entrance]
  Curtain --> AppShell[Pastalicious SPA Shell]

  subgraph CentralisedData["Centralised Data Layer (src/data/)"]
    MenuTS[menu.ts · Dishes & INR Pricing]
    OffersTS[offers.ts · Seasonal Evenings]
    ConfigTS[restaurant.ts & reservation.config.ts]
    MediaTS[media.ts · WebP / AVIF / LQIP Manifest]
  end

  AppShell --> Selectors[lib/selectors.ts]
  CentralisedData --> Selectors
  Selectors --> Sections[13 Lazy-Loaded Editorial Sections]

  subgraph ClientState["Consent-Gated Browser State (Zustand + Zod)"]
    ConsentStore[consent.store.ts · pastalicious.consent.v1]
    PreorderStore[preorder.store.ts · pastalicious.preorder.v1]
    ReservationStore[reservation.store.ts · pastalicious.reservation.v1]
  end

  ConsentStore -->|Governs persistence & 1-click Delete| PreorderStore
  ConsentStore -->|Governs persistence & 1-click Delete| ReservationStore
  Sections <--> PreorderStore
  Sections <--> ReservationStore

  ReservationStore --> Form[ReservationsSection · RHF + Zod + Age/Privacy Consents]
  Form --> Adapter[ApiReservationAdapter · POST /api/reservations]
```

### Reservation Request Backend Sequence

```mermaid
sequenceDiagram
  autonumber
  participant Guest as Browser Client
  participant Adapter as ApiReservationAdapter
  participant API as Vercel Serverless (/api/reservations.ts)
  participant DB as Optional Supabase REST (Free Tier)
  participant Mail as Optional Resend API (Free Tier)

  Guest->>Adapter: Submit validated form + unchecked consents
  Adapter->>API: HTTPS POST /api/reservations (JSON <= 16 KB)
  API->>API: Server-side Zod validation & REQ-XXXXXX generation
  alt SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY configured
    API->>DB: HTTPS POST row (status: request_received)
  end
  alt RESEND_API_KEY configured
    API->>Mail: HTTPS POST dining room notification email
  end
  API-->>Adapter: HTTP 201 { status: "request_received", reference, createdAt }
  Adapter-->>Guest: Display reference & downloadable request ticket
```

---

## Design System & Typography Tokens

All visual tokens live in [src/styles/tokens.css](file:///Users/ananyabiju/Desktop/pastalicious/src/styles/tokens.css) and [tailwind.config.ts](file:///Users/ananyabiju/Desktop/pastalicious/tailwind.config.ts). Components **never** hardcode hex values and alternate strictly between **Dark** (`#45151F` / `#29201D`) and **Light** (`#F6F0E6` / `#E9D8BA`) sections with WCAG AA verified semantic foregrounds.

| Token | Hex Value | Role | Contrast Treatment |
|---|---|---|---|
| `--wine` | `#45151F` | Primary dark section ground | Burgundy paired with `--ivory` & `--text-gold-on-dark` |
| `--cherry` | `#681F2D` | Warm burgundy secondary ground | Used in Dessert Room & curtain pleats |
| `--espresso` | `#29201D` | Deep ground & light-mode primary ink | `>= 12:1` contrast against `--ivory` |
| `--ivory` | `#F6F0E6` | Primary light ground / dark-mode ink | Warm linen texture overlay |
| `--cream` | `#E9D8BA` | Secondary warm light surface & stone rims | Paired with darkened muted/accent inks |
| `--tomato` | `#C94B35` | Primary CTA accent only | Darkened via `--text-tomato-btn` & `--text-accent-on-light` for AA |
| `--gold` | `#B79558` | Hairline rules, numerals & focus rings | Adjusted per surface (`--text-gold-on-light` / `--text-gold-on-dark`) |
| `--olive` | `#555B35` | Vegetarian marks (`VegMark`) & veg toggle | Accompanied by text label (`Veg` / `Non-Veg`) |

### Self-Hosted Typeface Trio (`font-display: swap`)
1. **Cormorant Garamond** (`400`, `500`, `600`, Regular & Italic) — Editorial display headlines.
2. **DM Sans** (`400`, `500`, `600`) — Navigation, forms, UI controls, and accessible body copy (`>= 16px`).
3. **Pinyon Script** (`400`) — Italian phrases and flagship dish callouts strictly `>= 28px`.

---

## Tech Stack & Dependency Registry

Every runtime and development package is tracked and justified in [AGENTS.md](file:///Users/ananyabiju/Desktop/pastalicious/AGENTS.md):

| Package | Category | Purpose in Pastalicious |
|---|---|---|
| `react`, `react-dom` | Runtime | Core UI runtime (React 18, StrictMode) |
| `gsap` | Motion | Scroll-driven ScrollTrigger choreography (`Art of Pasta`, `Signature Reel`, `Menu Book`) inside `gsap.context()` |
| `framer-motion` | Motion | Declarative dialog/sheet transitions & circular table plate presence |
| `zustand` | State | Lightweight versioned stores (`preorder`, `reservation`, `consent`) with Zod rehydration |
| `react-hook-form` + `zod` | Validation | Zero-lag accessible inline form validation & server payload schemas |
| `lucide-react` | UI Icons | Minimal monochrome UI iconography |
| `@fontsource/*` | Fonts | 100% self-hosted WOFF/WOFF2 font subsets (zero external CDN requests) |
| `sharp` | Asset Pipeline | Automated WebP + AVIF responsive generation, circular cropping, halo trimming & LQIP base64 |
| `vitest` + `@testing-library/react` | Unit QA | Selector purity, INR propagation, consent deletion, 3s curtain timer & API handler unit tests |
| `@playwright/test` | E2E & Visual QA | Automated browser tests across `1440×900`, `1280×800`, `768×1024`, `390×844`, `360×800` |

---

## Interactive Sections Breakdown (01–13)

| # | Section | Ground | Core Motion / Interaction | Source |
|---|---|---|---|---|
| 00 | **Curtain Entrance** | Wine Silk | 3.0s total sequence (`1.8s` hold + `1.2s` GPU parting) | [CurtainLoader.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/components/layout/CurtainLoader.tsx) |
| 01 | **A Table of Italian Art** | Wine Dark | 8-plate rotating turntable + pointer inertia + *Discover Dish* modal | [HeroSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/01-hero/HeroSection.tsx) |
| 02 | **Build Your Own Pasta Table** | Ivory Light | 1–12 dish symmetric centering algorithm + Veg toggle + mobile sheet | [BuildTableSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/02-build-table/BuildTableSection.tsx) |
| 03 | **The Art of Pasta** | Espresso Dark | 6-step scroll-pinned dough-to-pass culinary narrative | [ArtOfPastaSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/03-art-of-pasta/ArtOfPastaSection.tsx) |
| 04 | **Experience Gallery** | Cream Light | 8 expanding photographic vertical strips (hover & keyboard focus) | [ExperienceGallerySection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/04-experience-gallery/ExperienceGallerySection.tsx) |
| 05 | **Signature Pasta Reel** | Wine Dark | Horizontal scroll-linked showcase on desktop; native snap on mobile | [PastaReelSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/05-pasta-reel/PastaReelSection.tsx) |
| 06 | **The Dessert Room** | Cherry Dark | Asymmetric editorial showcase for all 9 Dolci with pairing reveal | [DessertRoomSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/06-dessert-room/DessertRoomSection.tsx) |
| 07 | **The Drinks Collection** | Ivory Light | Drag & keyboard arrow horizontal carousel of 14 zero-proof beverages | [DrinksSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/07-drinks/DrinksSection.tsx) |
| 08 | **The Menu Book** | Dark → Warm | Viewport-framed CSS 3D flip book + auto-pagination + accessible menu list | [MenuBookSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/08-menu-book/MenuBookSection.tsx) |
| 09 | **Inside the Kitchen** | Espresso Dark | `clip-path` before/after split slider with Pointer Events & Arrow keys | [InsideKitchenSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/09-inside-kitchen/InsideKitchenSection.tsx) |
| 10 | **The Atmosphere** | Cream Light | Horizontal mood gallery linking seating presets directly to bookings | [AtmosphereSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/10-atmosphere/AtmosphereSection.tsx) |
| 11 | **Special Experiences** | Wine Dark | Curated evening packages (`OffersSection`) syncing with reservation drafts | [OffersSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/11-offers/OffersSection.tsx) |
| 12 | **Request a Table** | Ivory Light | SVG WAI-ARIA floor plan, optional 30m/15m SMS reminders, live PDF ticket export | [ReservationsSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/12-reservations/ReservationsSection.tsx) |
| 13 | **Footer & Legal Hub** | Espresso Dark | Hours, Bengaluru contact, Policies modal, Cookie banner & Data Deletion | [FooterSection.tsx](file:///Users/ananyabiju/Desktop/pastalicious/src/sections/13-footer/FooterSection.tsx) |

---

## Folder Structure & Code Map

```text
pastalicious/
├── api/
│   └── reservations.ts          # First-party Vercel Serverless POST /api/reservations handler
├── public/assets/
│   ├── images/                  # Optimized WebP + AVIF sizes (480, 960, 1600, 2400)
│   └── STYLE.md                 # Brand photography art-direction specification
├── scripts/
│   ├── optimize-images.ts       # Sharp WebP/AVIF pipeline, circular crop & edge halo trimming
│   ├── generate-manifest.ts     # Auto-generates src/data/media.ts dimensions & LQIP
│   └── check-assets.ts          # Build gate failing on missing files or >400KB assets
├── src/
│   ├── components/
│   │   ├── layout/              # CurtainLoader, Nav, LazySection, ProgressRail, BrandWordmark
│   │   ├── legal/               # CookieConsentBanner, LegalHubDialog (Policies & Data Erasure)
│   │   ├── media/               # ResponsiveImage, CircleDish, FloatingIngredient
│   │   └── ui/                  # Button, Field, Pill, PriceTag, Sheet, Stepper, VegMark
│   ├── data/                    # Single source of truth: menu, offers, legal, imageLicenses, media
│   ├── lib/                     # format.ts (en-IN ₹), selectors.ts, reminders.ts, ticketPdf.ts, storage.ts, motion.ts, a11y.ts
│   ├── sections/                # Isolated section modules 01-hero through 13-footer
│   ├── services/reservation/    # ReservationAdapter interface + Api/Local/Mailto adapters
│   └── state/                   # Zustand persisted stores (preorder, reservation, consent)
├── tests/
│   ├── unit/data.test.tsx       # Vitest suite (menu integrity, price propagation, erasure, API)
│   └── e2e/pastalicious.spec.ts # Playwright multi-viewport & full user journey suite
├── AGENTS.md                    # Architectural contract & phase log
└── vercel.json                  # Vercel Vite config + HTTP security & cache headers
```

---

## Build, Asset Pipeline & Testing Suite

### Asset Optimization Pipeline

```mermaid
flowchart LR
  Raw[Source Photography] -->|npm run assets:optimize| Sharp[Sharp Image Pipeline]
  Sharp -->|WebP + AVIF 480/960/1600/2400 + LQIP| Images[public/assets/images/]
  Images -->|npm run assets:manifest| Manifest[src/data/media.ts]
  Manifest -->|npm run assets:check| Gate{CI / Build Gate <= 400KB}
```

### Commands

```bash
# Install dependencies
npm install

# Run local frontend dev server
npm run dev

# Optimize source images, regenerate media.ts, and enforce size/alt budgets
npm run assets:optimize
npm run assets:manifest
npm run assets:check

# Run full quality & test verification
npm run typecheck     # Strict TypeScript check across src/, api/, scripts/, tests/
npm run lint          # ESLint + jsx-a11y + react-hooks
npm test              # Vitest unit tests (10 test cases)
npm run build         # Asset gate + tsc + Vite production build
npm run test:e2e      # Playwright QA across 5 viewports + E2E flow
```

---

## Backend API & Vercel Free-Tier Hosting

Pastalicious is deployed on the **Vercel Hobby tier (\$0/mo)** using native static + serverless architecture (`vercel.json`):

1. **First-Party Endpoint (`POST /api/reservations`)**: Re-validates every incoming payload with Zod, guards payload size (`<= 16 KB`), generates a server-authoritative `REQ-XXXXXX` reference code, and returns HTTP `201 Created` (`status: 'request_received'`).
2. **Optional Free-Tier Storage, Email & SMS Reminders**:
   Configure the following environment variables exclusively inside **Vercel Dashboard → Project → Settings → Environment Variables** (never in source files or Git):
   - `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` — Optional Supabase Postgres persistence (`https://` enforced).
   - `RESEND_API_KEY` & `RESERVATION_NOTIFY_EMAIL` — Optional notification email to the restaurant desk.
   - `RESEND_FROM_EMAIL` — Optional verified sender identity.
   - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, & `TWILIO_MESSAGING_SERVICE_SID` — Optional Twilio Scheduled SMS dispatch (`SendAt` 30 min & 15 min prior to seating when guests opt in).
3. **Offline Dev Compatibility**: [ApiReservationAdapter.ts](file:///Users/ananyabiju/Desktop/pastalicious/src/services/reservation/ApiReservationAdapter.ts) falls back seamlessly to [LocalRequestAdapter.ts](file:///Users/ananyabiju/Desktop/pastalicious/src/services/reservation/LocalRequestAdapter.ts) when previewed on static-only Vite `dev`/`preview` (`404`/`405`).

---

## Security & Privacy Engineering

| Control Area | Implementation |
|---|---|
| **Zero Committed Secrets** | `.gitignore` blocks `.env`, `.env.*`, `.vercel`, `*.pem`, `*.key`, `*.secret`, and raw secrets scans verify zero exposed keys in the repository. Environment variables live strictly server-side in Vercel (`process.env`). |
| **Transport & Header Encryption** | Vercel enforces HTTPS TLS everywhere with HTTP security headers in `vercel.json`: `Strict-Transport-Security` (2-year `includeSubDomains; preload`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cache-Control: no-store` on `/api/*`. |
| **Server Log PII Hygiene** | `api/reservations.ts` logs only non-identifying booking metrics (`reference`, `date`, `time`, `guests`, `seating`) — guest emails, phone numbers, and names are omitted from runtime logs. |
| **Zero Third-Party Tracking SDKs** | Zero analytics scripts, zero ad pixels, and zero remote Google Fonts/image hotlinks. All assets are bundled/self-hosted locally. |
| **Consent & Right to Erasure** | `CookieConsentBanner` gives equal prominence to *Reject Non-Essential*, *Preferences & Data*, and *Accept All*; Reservation form enforces unchecked privacy & 18+/guardian consent checkboxes; `Delete My Saved Data` clears all local keys immediately. |

---

## Photography Credits & Licensing

All non-atelier food and beverage photographs are self-hosted locally from verified **Wikimedia Commons Creative Commons / Public Domain** sources and listed interactively inside the website's **Image Licenses** tab ([src/data/imageLicenses.ts](file:///Users/ananyabiju/Desktop/pastalicious/src/data/imageLicenses.ts)).

| Category | Item | Photographer / Creator | License |
|---|---|---|---|
| **Dolci** | Classic Tiramisu | Navneet Sharma | CC BY-SA 4.0 |
| **Dolci** | Panna Cotta | Pmani1 | CC BY-SA 4.0 |
| **Dolci** | Chocolate Fondant | Riyadh Al Balushi | CC BY-SA 2.0 |
| **Dolci** | Sicilian Cannoli | mat's eye | CC BY 2.0 |
| **Dolci** | Affogato | Andy Li | CC0 (Public Domain) |
| **Dolci** | Lemon & Almond Torta Caprese | Andy Li | CC0 (Public Domain) |
| **Dolci** | Torta della Nonna | fugzu (Pistoia, Italia) | CC BY 2.0 |
| **Dolci** | Profiteroles al Cioccolato | stu_spivack | CC BY-SA 2.0 |
| **Dolci** | Semifreddo alle Noci & Cacao | stu_spivack | CC BY-SA 2.0 |
| **Drinks** | Blood Orange Italian Soda | Missvain (Sarah Stierch) | CC BY 4.0 |
| **Drinks** | Citrus Lemon & Basil Cooler | Lance Cheung / USDA | Public Domain |
| **Drinks** | White Peach Spritz (Zero-Proof) | Missvain (Sarah Stierch) | CC BY 4.0 |
| **Drinks** | Espresso Romano | Takeaway | CC BY-SA 3.0 |
| **Drinks** | Velvet Cappuccino | Aneth David (SLU) | CC BY-SA 4.0 |
| **Drinks** | Iced Caffè Shakerato | Sannidhishetty | CC BY-SA 4.0 |
| **Drinks** | Pomegranate & Sage Mocktail | Peter | CC BY-SA 2.0 |
| **Drinks** | Strawberry Hibiscus Fizz | Andy Li | CC0 (Public Domain) |
| **Drinks** | Dark Cioccolato Calda | Dennis Lamczak | CC BY-SA 3.0 |
| **Drinks** | Tiramisu Cold Brew Cream | Irini Xasiotou | CC BY-SA 4.0 |
| **Drinks** | Espresso Botanical Tonico | Bex Walton | CC BY 2.0 |
| **Drinks** | Chinotto Botanical Spritz | Geoff Peters | CC BY 2.0 |
| **Drinks** | Lemon Balm & Lime Fizz | Alkemieug | CC BY-SA 4.0 |
| **Drinks** | Sicilian Fruit Granita Cooler | Adriao | CC BY 3.0 |
| **Pasta / Risotto / Starters** | Bucatini all'Amatriciana | stu_spivack | CC BY-SA 2.0 |
| **Pasta / Risotto / Starters** | Cacio e Pepe Tonnarelli | DC | CC BY-SA 3.0 |
| **Pasta / Risotto / Starters** | Gnocchi al Gorgonzola e Noci | cyclonebill | CC BY-SA 2.0 |
| **Pasta / Risotto / Starters** | Risotto Cacio e Pepe | Luca Nebuloni | CC BY 2.0 |
| **Pasta / Risotto / Starters** | Crostini al Pomodoro | Marieke Kuijjer | CC BY-SA 2.0 |
| **Pasta / Risotto / Starters** | Tartina di Caprino & Barbabietola | Ruth Hartnup | CC BY 2.0 |
| **Atelier Studio Visuals** | Rotating Table, Signature Plates, Kitchen & Botanicals | Pastalicious Atelier | All Rights Reserved |

---

## Acknowledgements

- Typography delivered via [@fontsource](https://fontsource.org/) self-hosted font packages (*Cormorant Garamond*, *DM Sans*, *Pinyon Script*).
- Real culinary photography courtesy of the contributors of **Wikimedia Commons** under Creative Commons and CC0 Public Domain licenses.
- Designed, architected, and verified with strict TypeScript, ESLint (`jsx-a11y`), Vitest, and Playwright multi-viewport automation.
