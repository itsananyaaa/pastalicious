import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SeatingOptionId } from '@/data/types';
import { createValidatedStorage } from '@/lib/storage';

const seatingEnum = z.enum([
  'intimate-table',
  'window-seating',
  'family-table',
  'chefs-counter',
]);

const reservationDraftSchema = z.object({
  date: z.string(),
  time: z.string(),
  guests: z.number().int().min(1).max(12),
  seating: seatingEnum,
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  specialRequests: z.string(),
  selectedOfferId: z.string().nullable(),
  remind30Min: z.boolean().optional(),
  remind15Min: z.boolean().optional(),
});

export type ReservationDraft = z.infer<typeof reservationDraftSchema>;

export interface ReservationState extends ReservationDraft {
  updateDraft: (patch: Partial<ReservationDraft>) => void;
  selectSeating: (seating: SeatingOptionId) => void;
  selectOffer: (offerId: string | null, suggestedSeating?: SeatingOptionId) => void;
  resetDraft: () => void;
}

export const RESERVATION_STORAGE_KEY = 'pastalicious.reservation.v1';

function getDefaultDateISO(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

const INITIAL_DRAFT: ReservationDraft = {
  date: getDefaultDateISO(),
  time: '19:15',
  guests: 2,
  seating: 'intimate-table',
  name: '',
  email: '',
  phone: '',
  specialRequests: '',
  selectedOfferId: null,
  remind30Min: false,
  remind15Min: false,
};

export const useReservationStore = create<ReservationState>()(
  persist(
    (set) => ({
      ...INITIAL_DRAFT,
      updateDraft: (patch) => set((state) => ({ ...state, ...patch })),
      selectSeating: (seating) => set({ seating }),
      selectOffer: (offerId, suggestedSeating) =>
        set((state) => ({
          selectedOfferId: offerId,
          seating: suggestedSeating ?? state.seating,
        })),
      resetDraft: () => set({ ...INITIAL_DRAFT, date: getDefaultDateISO() }),
    }),
    {
      name: RESERVATION_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() =>
        createValidatedStorage(reservationDraftSchema, { optionalConsentGated: true }),
      ),
      partialize: (state) => ({
        date: state.date,
        time: state.time,
        guests: state.guests,
        seating: state.seating,
        name: state.name,
        email: state.email,
        phone: state.phone,
        specialRequests: state.specialRequests,
        selectedOfferId: state.selectedOfferId,
        remind30Min: Boolean(state.remind30Min),
        remind15Min: Boolean(state.remind15Min),
      }),
    },
  ),
);
