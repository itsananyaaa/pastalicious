import { ApiReservationAdapter } from './ApiReservationAdapter';
import type { ReservationAdapter } from './ReservationAdapter';

export type {
  ReservationAdapter,
  ReservationPreorderItem,
  ReservationRequest,
  ReservationResult,
} from './ReservationAdapter';
export { ApiReservationAdapter } from './ApiReservationAdapter';
export { LocalRequestAdapter } from './LocalRequestAdapter';
export { MailtoAdapter } from './MailtoAdapter';

/**
 * Active reservation adapter instance.
 * Posts to the first-party Vercel Serverless endpoint (`/api/reservations`),
 * with automatic offline fallback to `LocalRequestAdapter` on static previews.
 */
export const reservationAdapter: ReservationAdapter = new ApiReservationAdapter();
