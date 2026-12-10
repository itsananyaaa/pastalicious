export interface SmsReminderPreferences {
  thirtyMinutesBefore: boolean;
  fifteenMinutesBefore: boolean;
}

export interface ScheduledSmsReminder {
  offsetMinutes: 30 | 15;
  scheduledForISO: string;
  scheduledForIST: string;
  message: string;
  status: 'scheduled_twilio_sms' | 'scheduled_local_preview';
}

const IST_OFFSET_MS = 330 * 60_000;

/**
 * Parses an Indian dining date (`YYYY-MM-DD`) and time (`HH:MM`) strictly in IST (`+05:30`).
 */
export function computeSeatingEpochMs(dateISO: string, timeHHMM: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO) || !/^\d{2}:\d{2}$/.test(timeHHMM)) {
    return null;
  }
  const ms = Date.parse(`${dateISO}T${timeHHMM}:00+05:30`);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Formats an epoch timestamp strictly in `HH:MM IST` deterministically across host timezones.
 */
export function formatISTClock(epochMs: number): string {
  const shifted = new Date(epochMs + IST_OFFSET_MS);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} IST`;
}

/**
 * Computes exact SMS reminder timings (30 min and/or 15 min prior in IST) and message copy.
 */
export function buildSmsReminderPlan(params: {
  date: string;
  time: string;
  guests: number;
  seatingLabel: string;
  reference?: string;
  prefs?: SmsReminderPreferences;
  gatewayActive?: boolean;
  nowMs?: number;
}): ScheduledSmsReminder[] {
  const { date, time, guests, seatingLabel, reference, prefs, gatewayActive = false, nowMs } = params;
  if (!prefs || (!prefs.thirtyMinutesBefore && !prefs.fifteenMinutesBefore)) {
    return [];
  }

  const seatingMs = computeSeatingEpochMs(date, time);
  if (seatingMs === null) return [];

  const offsets: Array<30 | 15> = [];
  if (prefs.thirtyMinutesBefore) offsets.push(30);
  if (prefs.fifteenMinutesBefore) offsets.push(15);

  const plan: ScheduledSmsReminder[] = [];
  for (const offsetMinutes of offsets) {
    const sendMs = seatingMs - offsetMinutes * 60_000;
    if (typeof nowMs === 'number' && sendMs <= nowMs) {
      continue;
    }
    const guestWord = guests === 1 ? 'guest' : 'guests';
    const refPart = reference ? ` Ref: ${reference}.` : '';
    plan.push({
      offsetMinutes,
      scheduledForISO: new Date(sendMs).toISOString(),
      scheduledForIST: formatISTClock(sendMs),
      message: `Pastalicious Reminder: Your table request for ${guests} ${guestWord} (${seatingLabel}) on ${date} at ${time} IST is in ${offsetMinutes} minutes.${refPart}`,
      status: gatewayActive ? 'scheduled_twilio_sms' : 'scheduled_local_preview',
    });
  }

  return plan;
}

export function formatReminderOffsetsSummary(prefs?: SmsReminderPreferences): string {
  if (!prefs) return '';
  if (prefs.thirtyMinutesBefore && prefs.fifteenMinutesBefore) {
    return '30 min & 15 min prior (SMS)';
  }
  if (prefs.thirtyMinutesBefore) return '30 min prior (SMS)';
  if (prefs.fifteenMinutesBefore) return '15 min prior (SMS)';
  return '';
}
