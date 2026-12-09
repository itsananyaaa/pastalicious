# Pastalicious — Italian Pasta Atelier

Single-page editorial restaurant website built with Vite, React 18, TypeScript (strict), Tailwind CSS, GSAP + ScrollTrigger, Framer Motion, Zustand, and React Hook Form + Zod.

> **Sample Data Notice**: All dishes, INR prices, offers, hours, addresses, and ingredients are illustrative sample data marked `"Sample data — replace before launch"`.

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

## Editing Sample Content (Single Source of Truth)

- **Menu, Categories & Prices**: Edit `src/data/menu.ts`. All prices are stored as integer Indian Rupees (`priceINR`) and formatted exclusively via `src/lib/format.ts` (`Intl.NumberFormat('en-IN')`).
- **Offers & Experiences**: Edit `src/data/offers.ts`. Toggle `enabled: false` to hide an offer or fill `priceLabel`, `validity`, and `terms`.
- **Hours, Address, Phone, Socials**: Edit `src/data/restaurant.ts`. Replace `null` placeholders with verified details before launch.
- **Reservation Rules & Seating Capacities**: Edit `src/data/reservation.config.ts` (`minAdvanceHours`, `maxAdvanceDays`, `slots`, `closedDates`, `seatingOptions`).

---

## Swapping in a Real Reservation Backend

Reservations run through `ReservationAdapter` in `src/services/reservation/ReservationAdapter.ts`:

```ts
export interface ReservationAdapter {
  submit(req: ReservationRequest): Promise<ReservationResult>;
}
```

1. Implement a new adapter class (e.g., `src/services/reservation/ApiReservationAdapter.ts`) that `POST`s `ReservationRequest` to your booking API or table-management provider.
2. Only a real backend adapter that verifies live table inventory may return `status: 'confirmed'`; the default `LocalRequestAdapter` strictly returns `status: 'request_received'`.
3. Update the export in `src/services/reservation/index.ts`:
   ```ts
   export const reservationAdapter: ReservationAdapter = new ApiReservationAdapter();
   ```
