import type { Offer } from './types';

/**
 * Sample experiences & offers — replace or toggle `enabled` before launch.
 */
export const OFFERS: Offer[] = [
  {
    id: 'pasta-night',
    title: 'Pasta Night',
    italianSubtitle: 'La Notte della Pasta',
    summary:
      'A curated tasting sequence of three handmade shapes paired with house focaccia and a seasonal non-alcoholic botanical spritz.',
    imageRef: 'interior-chefs-counter',
    priceLabel: 'Sample pricing on request',
    terms: 'Sample offer — timings and inclusions subject to confirmation.',
    enabled: true,
    suggestedSeating: 'chefs-counter',
  },
  {
    id: 'italian-date-night',
    title: 'Italian Date Night',
    italianSubtitle: 'Una Sera per Due',
    summary:
      'Candlelit corner table for two featuring shared burrata antipasti, two signature pastas, classic tiramisu, and espresso.',
    imageRef: 'interior-intimate-table',
    priceLabel: 'Sample pricing on request',
    terms: 'Sample offer — advance request recommended.',
    enabled: true,
    suggestedSeating: 'intimate-table',
  },
  {
    id: 'chefs-special',
    title: 'Chef’s Special',
    italianSubtitle: 'Creazione del Giorno',
    summary:
      'Limited-batch stuffed pasta crafted around seasonal market produce, served exclusively at the evening counter.',
    imageRef: 'kitchen-plating',
    terms: 'Sample offer — limited portions each evening.',
    enabled: true,
    suggestedSeating: 'chefs-counter',
  },
  {
    id: 'weekend-indulgence',
    title: 'Weekend Indulgence',
    italianSubtitle: 'Pranzo della Domenica',
    summary:
      'Unhurried weekend table for groups sharing antipasti boards, baked lasagna, slow-simmered sauces, and warm dolci.',
    imageRef: 'interior-family-table',
    terms: 'Sample offer — ideal for 4 to 10 guests.',
    enabled: true,
    suggestedSeating: 'family-table',
  },
  {
    id: 'dessert-pairing-experience',
    title: 'Dessert Pairing Experience',
    italianSubtitle: 'Dolci e Caffè',
    summary:
      'An intimate sweet finale pairing warm chocolate fondant and tiramisu with single-origin espresso and chilled citrus coolers.',
    imageRef: 'dessert-classic-tiramisu',
    terms: 'Sample offer — available after 20:30 on request.',
    enabled: true,
    suggestedSeating: 'window-seating',
  },
];
