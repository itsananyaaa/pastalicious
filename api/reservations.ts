import { z } from 'zod';

interface ScheduledSmsReminder {
  offsetMinutes: 30 | 15;
  scheduledForISO: string;
  scheduledForIST: string;
  message: string;
  status: 'scheduled_twilio_sms' | 'scheduled_local_preview';
}

const IST_OFFSET_MS = 330 * 60_000;

function formatISTClock(epochMs: number): string {
  const shifted = new Date(epochMs + IST_OFFSET_MS);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} IST`;
}

function buildSmsReminderPlan(params: {
  date: string;
  time: string;
  guests: number;
  seatingLabel: string;
  reference: string;
  prefs?: { thirtyMinutesBefore: boolean; fifteenMinutesBefore: boolean };
  gatewayActive: boolean;
  nowMs: number;
}): ScheduledSmsReminder[] {
  const { date, time, guests, seatingLabel, reference, prefs, gatewayActive, nowMs } = params;
  if (!prefs || (!prefs.thirtyMinutesBefore && !prefs.fifteenMinutesBefore)) return [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return [];
  const seatingMs = Date.parse(`${date}T${time}:00+05:30`);
  if (Number.isNaN(seatingMs)) return [];

  const offsets: Array<30 | 15> = [];
  if (prefs.thirtyMinutesBefore) offsets.push(30);
  if (prefs.fifteenMinutesBefore) offsets.push(15);

  const plan: ScheduledSmsReminder[] = [];
  for (const offsetMinutes of offsets) {
    const sendMs = seatingMs - offsetMinutes * 60_000;
    if (sendMs <= nowMs) continue;
    const guestWord = guests === 1 ? 'guest' : 'guests';
    plan.push({
      offsetMinutes,
      scheduledForISO: new Date(sendMs).toISOString(),
      scheduledForIST: formatISTClock(sendMs),
      message: `Pastalicious Reminder: Your table request for ${guests} ${guestWord} (${seatingLabel}) on ${date} at ${time} IST is in ${offsetMinutes} minutes. Ref: ${reference}.`,
      status: gatewayActive ? 'scheduled_twilio_sms' : 'scheduled_local_preview',
    });
  }
  return plan;
}

const SEATING_LABELS: Record<'intimate-table' | 'window-seating' | 'family-table' | 'chefs-counter', string> = {
  'intimate-table': 'Intimate Table',
  'window-seating': 'Window Seating',
  'family-table': 'Family Table',
  'chefs-counter': "Chef's Counter",
};

const reservationPayloadSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid reservation date.'),
  time: z.string().min(4, 'Invalid reservation time.'),
  guests: z.number().int().min(1).max(12),
  seating: z.enum(['intimate-table', 'window-seating', 'family-table', 'chefs-counter']),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().min(10).max(24),
  specialRequests: z.string().max(500).optional(),
  selectedOfferId: z.string().max(80).nullable().optional(),
  preorderItems: z
    .array(
      z.object({
        dishId: z.string().min(1),
        name: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
        priceINR: z.number().int().min(0),
      }),
    )
    .max(50),
  preorderTotalINR: z.number().int().min(0),
  smsReminders: z
    .object({
      thirtyMinutesBefore: z.boolean().default(false),
      fifteenMinutesBefore: z.boolean().default(false),
    })
    .optional(),
});

function generateServerReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)]!;
  }
  return `REQ-${suffix}`;
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

/**
 * First-party Vercel Serverless endpoint: `POST /api/reservations`.
 * Validates booking requests with Zod, returns a server-generated request reference,
 * and optionally forwards notifications via free-tier Supabase or Resend env vars.
 */
export async function POST(request: Request): Promise<Response> {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 16384) {
    return jsonResponse({ status: 'failed', message: 'Reservation payload too large.' }, 413);
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonResponse({ status: 'failed', message: 'Invalid JSON request body.' }, 400);
  }

  const parsed = reservationPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonResponse(
      {
        status: 'failed',
        message: 'Some reservation fields failed server validation.',
      },
      422,
    );
  }

  const payload = parsed.data;
  const reference = generateServerReference();
  const createdAt = new Date().toISOString();

  // Optional Twilio Scheduled Messaging (requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN & TWILIO_MESSAGING_SERVICE_SID)
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioAuth = process.env.TWILIO_AUTH_TOKEN;
  const twilioMessagingSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
  const twilioActive = Boolean(twilioSid && twilioAuth && twilioMessagingSid);

  const scheduledSmsReminders = buildSmsReminderPlan({
    date: payload.date,
    time: payload.time,
    guests: payload.guests,
    seatingLabel: SEATING_LABELS[payload.seating],
    reference,
    prefs: payload.smsReminders,
    gatewayActive: twilioActive,
    nowMs: Date.now(),
  });

  if (twilioActive && scheduledSmsReminders.length > 0) {
    const authHeader = `Basic ${Buffer.from(`${twilioSid}:${twilioAuth}`).toString('base64')}`;
    const toNumber = payload.phone.startsWith('+')
      ? payload.phone.replace(/\s+/g, '')
      : `+91${payload.phone.replace(/\D/g, '').slice(-10)}`;

    await Promise.all(
      scheduledSmsReminders.map(async (rem) => {
        // Twilio Scheduled Messaging accepts SendAt between +15 min and +7 days
        const diffMs = Date.parse(rem.scheduledForISO) - Date.now();
        if (diffMs < 15 * 60_000 || diffMs > 7 * 86400_000) return;

        const formBody = new URLSearchParams({
          To: toNumber,
          MessagingServiceSid: twilioMessagingSid!,
          ScheduleType: 'fixed',
          SendAt: rem.scheduledForISO,
          Body: rem.message,
        });
        await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formBody.toString(),
        }).catch(() => undefined);
      }),
    );
  }

  // Optional Supabase Postgres persistence (free tier) — requires TLS HTTPS URL
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseUrl && supabaseKey && supabaseUrl.startsWith('https://')) {
    const dbRes = await fetch(`${supabaseUrl}/rest/v1/reservations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        reference,
        created_at: createdAt,
        reservation_date: payload.date,
        seating_time: payload.time,
        guests: payload.guests,
        seating_zone: payload.seating,
        guest_name: payload.name,
        guest_email: payload.email,
        guest_phone: payload.phone,
        special_requests: payload.specialRequests ?? null,
        selected_offer_id: payload.selectedOfferId ?? null,
        preorder_items: payload.preorderItems,
        preorder_total_inr: payload.preorderTotalINR,
        sms_reminders: scheduledSmsReminders,
        status: 'request_received',
      }),
    });

    if (!dbRes.ok) {
      return jsonResponse(
        { status: 'failed', message: 'Unable to record reservation request right now.' },
        502,
      );
    }
  }

  // Optional Resend email alert (free tier: 3,000 emails/mo)
  const resendKey = process.env.RESEND_API_KEY;
  const notifyTo = process.env.RESERVATION_NOTIFY_EMAIL || 'pastalicious@gmail.co.in';
  if (resendKey) {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resendKey}`,
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || 'Pastalicious Reservations <onboarding@resend.dev>',
        to: [notifyTo],
        reply_to: payload.email,
        subject: `Pastalicious Table Request ${reference} — ${payload.date} (${payload.guests} guests)`,
        text: [
          `Reference: ${reference}`,
          `Date & Time: ${payload.date} at ${payload.time}`,
          `Guests: ${payload.guests} · Zone: ${payload.seating}`,
          `Guest: ${payload.name} (${payload.phone}, ${payload.email})`,
          payload.selectedOfferId ? `Requested Experience: ${payload.selectedOfferId}` : '',
          payload.specialRequests ? `Notes: ${payload.specialRequests}` : '',
          payload.preorderItems.length > 0
            ? `Pre-order Wishlist (₹${payload.preorderTotalINR}):\n` +
              payload.preorderItems.map((i) => `- ${i.quantity}x ${i.name}`).join('\n')
            : 'No pre-order items attached.',
          scheduledSmsReminders.length > 0
            ? `SMS Reminders Requested:\n` +
              scheduledSmsReminders
                .map((r) => `- ${r.offsetMinutes}m prior (${r.scheduledForIST}): ${r.status}`)
                .join('\n')
            : '',
        ]
          .filter(Boolean)
          .join('\n'),
      }),
    }).catch(() => undefined);
  }

  console.info(
    JSON.stringify({
      event: 'reservation_request_received',
      reference,
      date: payload.date,
      time: payload.time,
      guests: payload.guests,
      seating: payload.seating,
      preorderCount: payload.preorderItems.length,
      smsReminderCount: scheduledSmsReminders.length,
      createdAt,
    }),
  );

  return jsonResponse(
    {
      status: 'request_received',
      reference,
      createdAt,
      message:
        'Your reservation request has been received. The restaurant will confirm with you directly.',
      scheduledSmsReminders,
    },
    201,
  );
}
