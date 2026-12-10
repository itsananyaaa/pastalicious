import type { SeatingOptionId } from '@/data/types';
import type { ScheduledSmsReminder, SmsReminderPreferences } from '@/lib/reminders';

export interface ReservationPreorderItem {
  dishId: string;
  name: string;
  quantity: number;
  priceINR: number;
}

export interface ReservationRequest {
  date: string;
  time: string;
  guests: number;
  seating: SeatingOptionId;
  name: string;
  email: string;
  phone: string; // Normalised Indian phone
  specialRequests?: string;
  selectedOfferId?: string | null;
  preorderItems: ReservationPreorderItem[];
  preorderTotalINR: number;
  smsReminders?: SmsReminderPreferences;
}

export type ReservationResult = {
  status: 'request_received' | 'confirmed' | 'failed';
  reference?: string;
  createdAt?: string;
  message: string;
  scheduledSmsReminders?: ScheduledSmsReminder[];
};

export interface ReservationAdapter {
  submit(req: ReservationRequest): Promise<ReservationResult>;
}
