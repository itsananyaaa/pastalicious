import { LocalRequestAdapter } from './LocalRequestAdapter';
import type { ReservationAdapter } from './ReservationAdapter';

export type {
  ReservationAdapter,
  ReservationPreorderItem,
  ReservationRequest,
  ReservationResult,
} from './ReservationAdapter';
export { LocalRequestAdapter } from './LocalRequestAdapter';
export { MailtoAdapter } from './MailtoAdapter';

/**
 * Active reservation adapter instance.
 * Replace `LocalRequestAdapter` with a backend API adapter (e.g. `ApiReservationAdapter`)
 * before launch when live confirmation is available.
 */
export const reservationAdapter: ReservationAdapter = new LocalRequestAdapter();
