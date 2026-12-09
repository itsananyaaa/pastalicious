import { formatINR } from '@/lib/format';
import type { ReservationAdapter, ReservationRequest, ReservationResult } from './ReservationAdapter';

/**
 * Optional mailto adapter opening the guest's default email client with a pre-filled request.
 * Never returns `'confirmed'` because email dispatch does not guarantee table availability.
 */
export class MailtoAdapter implements ReservationAdapter {
  constructor(private readonly recipientEmail: string) {}

  async submit(req: ReservationRequest): Promise<ReservationResult> {
    const lines = [
      `Date: ${req.date}`,
      `Time: ${req.time}`,
      `Guests: ${req.guests}`,
      `Seating: ${req.seating}`,
      `Name: ${req.name}`,
      `Phone: ${req.phone}`,
      `Email: ${req.email}`,
      req.selectedOfferId ? `Experience Offer: ${req.selectedOfferId}` : '',
      req.specialRequests ? `Special Requests: ${req.specialRequests}` : '',
      '',
      req.preorderItems.length > 0
        ? `Pre-order Wishlist (${formatINR(req.preorderTotalINR)}):\n` +
          req.preorderItems.map((i) => `- ${i.quantity}x ${i.name}`).join('\n')
        : 'No pre-order wishlist attached.',
    ]
      .filter(Boolean)
      .join('\n');

    const subject = encodeURIComponent(`Pastalicious Reservation Request — ${req.date} (${req.guests} guests)`);
    const body = encodeURIComponent(lines);
    window.location.href = `mailto:${this.recipientEmail}?subject=${subject}&body=${body}`;

    return {
      status: 'request_received',
      createdAt: new Date().toISOString(),
      message:
        'Your reservation request email draft has been opened. The restaurant will confirm with you directly after receiving it.',
    };
  }
}
