import type { ReservationConfig } from './types';

/**
 * Sample reservation configuration — configure slots, advance rules, and closed dates before launch.
 */
export const RESERVATION_CONFIG: ReservationConfig = {
  minAdvanceHours: 3,
  maxAdvanceDays: 45,
  slots: [
    '12:30',
    '13:15',
    '14:00',
    '18:30',
    '19:15',
    '20:00',
    '20:45',
    '21:30',
    '22:15',
  ],
  closedDates: [], // Add ISO dates ('YYYY-MM-DD') for holidays/private buyouts
  partySize: { min: 1, max: 12 },
  seatingOptions: [
    {
      id: 'intimate-table',
      label: 'Intimate Table',
      italianLabel: 'Tavolo Intimo',
      description: 'Candlelit linen two-top or four-top tucked in the warm wine alcove.',
      minGuests: 1,
      maxGuests: 4,
    },
    {
      id: 'window-seating',
      label: 'Window Seating',
      italianLabel: 'Alla Finestra',
      description: 'Soft evening light by arched tall windows looking onto the courtyard.',
      minGuests: 1,
      maxGuests: 6,
    },
    {
      id: 'family-table',
      label: 'Family Table',
      italianLabel: 'Tavolata Grande',
      description: 'Long walnut communal table designed for generous sharing and celebrations.',
      minGuests: 4,
      maxGuests: 12,
    },
    {
      id: 'chefs-counter',
      label: "Chef's Counter",
      italianLabel: 'Banco Cucina',
      description: 'Front-row marble counter watching fresh pasta plated at the pass.',
      minGuests: 1,
      maxGuests: 4,
    },
  ],
  requestNotice:
    'This form submits a reservation request only. No payment is taken and availability is confirmed directly by our dining room team.',
};
