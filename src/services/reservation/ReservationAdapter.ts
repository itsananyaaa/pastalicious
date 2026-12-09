import type { SeatingOptionId } from '@/data/types';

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
}

export type ReservationResult = {
  status: 'request_received' | 'confirmed' | 'failed';
  reference?: string;
  createdAt?: string;
  message: string;
};

export interface ReservationAdapter {
  submit(req: ReservationRequest): Promise<ReservationResult>;
}
