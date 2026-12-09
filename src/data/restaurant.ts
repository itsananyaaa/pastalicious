import type { RestaurantConfig } from './types';

/**
 * Sample restaurant configuration — replace illustrative menus/hours before launch.
 */
export const RESTAURANT_CONFIG: RestaurantConfig = {
  name: 'Pastalicious',
  tagline: 'An Italian Pasta Atelier',
  italianTagline: 'Fatta a mano. Amata dall’anima.',
  story:
    'Pastalicious is an intimate dining room devoted to the craft of fresh pasta. Every strand, ribbon, and filled parcel is rolled by hand in small batches, paired with unhurried sauces and served at candlelit tables where dinner moves at its own unforced pace.',
  address: '14 Lavelle Road, Shanthala Nagar, Ashok Nagar, Bengaluru, Karnataka 560001 (Sample Address)',
  phone: '1234432156',
  email: 'pastalicious@gmail.co.in',
  hours: [
    { day: 'Tuesday – Thursday', open: '18:00', close: '23:00' },
    { day: 'Friday – Sunday', open: '12:30', close: '15:30' },
    { day: 'Friday – Sunday (Dinner)', open: '18:00', close: '23:30' },
    { day: 'Monday', open: '', close: '', closed: true },
  ],
  socials: [],
  currency: 'INR',
  dataNotice: 'Sample data — replace before launch. All menus, hours, and experiences are illustrative.',
};
