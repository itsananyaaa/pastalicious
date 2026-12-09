import type { ReservationAdapter, ReservationRequest, ReservationResult } from './ReservationAdapter';

function generateRequestReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)]!;
  }
  return `REQ-${suffix}`;
}

/**
 * Default local-only request adapter.
 * Simulates an ~800ms network roundtrip and returns `'request_received'` (never `'confirmed'`).
 */
export class LocalRequestAdapter implements ReservationAdapter {
  async submit(_req: ReservationRequest): Promise<ReservationResult> {
    await new Promise((resolve) => window.setTimeout(resolve, 800));
    return {
      status: 'request_received',
      reference: generateRequestReference(),
      createdAt: new Date().toISOString(),
      message:
        'Your reservation request has been received. The restaurant will confirm with you directly.',
    };
  }
}
