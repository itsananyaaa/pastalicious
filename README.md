# Pastalicious — Italian Pasta Atelier

Single-page editorial restaurant website built with Vite, React 18, TypeScript (strict), Tailwind CSS, GSAP + ScrollTrigger, Framer Motion, Zustand, and React Hook Form + Zod, deployed with a first-party Vercel Serverless API (`api/reservations.ts`).

---

## Development & Verification Commands

```bash
npm install
npm run dev           # Start Vite dev server
npm run typecheck     # Strict TypeScript check
npm run lint          # ESLint + jsx-a11y + react-hooks
npm test              # Vitest unit tests
npm run assets:check  # Verify all MediaManifest entries & KB budgets
npm run build         # Asset gate + tsc + production Vite bundle
npm run test:e2e      # Playwright multi-viewport smoke suite
```

---

## Editing Content (Single Source of Truth)

- **Menu, Categories & Prices**: Edit `src/data/menu.ts`. All prices are stored as integer Indian Rupees (`priceINR`) and formatted exclusively via `src/lib/format.ts` (`Intl.NumberFormat('en-IN')`).
- **Offers & Experiences**: Edit `src/data/offers.ts`. Toggle `enabled: false` to hide an offer or fill `priceLabel`, `validity`, and `terms`.
- **Hours, Address, Phone, Email, Socials**: Edit `src/data/restaurant.ts`.
- **Reservation Rules & Seating Capacities**: Edit `src/data/reservation.config.ts` (`minAdvanceHours`, `maxAdvanceDays`, `slots`, `closedDates`, `seatingOptions`).

---

## Reservation Backend Architecture (Vercel Free Hobby Tier)

Frontend requests pass through `ReservationAdapter` in `src/services/reservation/index.ts`, which uses `ApiReservationAdapter` to call `POST /api/reservations` (`api/reservations.ts`):

- **Server Validation**: `api/reservations.ts` validates incoming JSON payloads with Zod and issues an authoritative `REQ-XXXXXX` reference + timestamp.
- **Optional Free Persistence & Email Alerts** (configure via Vercel Project Environment Variables):
  - `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`: stores reservation rows in Supabase Postgres (free tier).
  - `RESEND_API_KEY` + `RESERVATION_NOTIFY_EMAIL`: sends instant email notifications to `pastalicious@gmail.co.in` via Resend (free tier: 3,000 emails/mo).
  - If neither is configured yet, `/api/reservations` logs the request in Vercel Runtime Logs and returns `status: 'request_received'`.
- Only a backend adapter that checks live table inventory may return `status: 'confirmed'`.
