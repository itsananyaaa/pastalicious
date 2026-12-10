import { LocalRequestAdapter } from './LocalRequestAdapter';
import type {
  ReservationAdapter,
  ReservationRequest,
  ReservationResult,
} from './ReservationAdapter';

/**
 * First-party API adapter posting to `/api/reservations` (Vercel Serverless Function).
 * When previewed on static-only Vite dev/preview without serverless routes mounted (HTTP 404/405),
 * cleanly falls back to `LocalRequestAdapter` so local offline testing continues working seamlessly.
 */
export class ApiReservationAdapter implements ReservationAdapter {
  private readonly fallback = new LocalRequestAdapter();

  async submit(req: ReservationRequest): Promise<ReservationResult> {
    try {
      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      if (response.status === 404 || response.status === 405) {
        return this.fallback.submit(req);
      }

      const data = (await response.json()) as Partial<ReservationResult>;
      if (!response.ok || data.status === 'failed') {
        return {
          status: 'failed',
          message:
            data.message ?? 'Unable to submit your reservation request right now. Please try again.',
        };
      }

      return {
        status: data.status ?? 'request_received',
        reference: data.reference,
        createdAt: data.createdAt,
        message:
          data.message ??
          'Your reservation request has been received. The restaurant will confirm with you directly.',
        scheduledSmsReminders: data.scheduledSmsReminders,
      };
    } catch {
      return {
        status: 'failed',
        message: 'Network error while sending your reservation request. Please try again.',
      };
    }
  }
}
