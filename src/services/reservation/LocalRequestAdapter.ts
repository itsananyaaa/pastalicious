import { buildSmsReminderPlan } from '@/lib/reminders';
import type { ReservationAdapter, ReservationRequest, ReservationResult } from './ReservationAdapter';

function generateRequestReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)]!;
  }
  return `REQ-${suffix}`;
}

const SEATING_LABELS: Record<ReservationRequest['seating'], string> = {
  'intimate-table': 'Intimate Table',
  'window-seating': 'Window Seating',
  'family-table': 'Family Table',
  'chefs-counter': "Chef's Counter",
};

/**
 * Default local-only request adapter.
 * Simulates an ~800ms network roundtrip and returns `'request_received'` (never `'confirmed'`).
 */
export class LocalRequestAdapter implements ReservationAdapter {
  async submit(req: ReservationRequest): Promise<ReservationResult> {
    await new Promise((resolve) => window.setTimeout(resolve, 800));
    const reference = generateRequestReference();
    const scheduledSmsReminders = buildSmsReminderPlan({
      date: req.date,
      time: req.time,
      guests: req.guests,
      seatingLabel: SEATING_LABELS[req.seating] ?? req.seating,
      reference,
      prefs: req.smsReminders,
      gatewayActive: false,
    });

    return {
      status: 'request_received',
      reference,
      createdAt: new Date().toISOString(),
      message:
        'Your reservation request has been received. The restaurant will confirm with you directly.',
      scheduledSmsReminders,
    };
  }
}
