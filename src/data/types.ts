export type CategoryId =
  | 'antipasti'
  | 'signature-pasta'
  | 'handmade-pasta'
  | 'risotto'
  | 'sides'
  | 'dolci'
  | 'beverages';

export type BookChapterId =
  | 'antipasti'
  | 'handmade-pasta'
  | 'signature-creations'
  | 'risotto-and-sides'
  | 'dolci'
  | 'beverages';

export type ImageRef = string;

export interface MediaAsset {
  id: ImageRef;
  alt: string;
  width: number;
  height: number;
  focalPoint: { x: number; y: number };
  lqip: string;
  srcSet: {
    480?: string;
    960?: string;
    1600?: string;
    2400?: string;
  };
  avifSrcSet?: {
    480?: string;
    960?: string;
    1600?: string;
    2400?: string;
  };
  defaultSrc: string;
  fullBleed?: boolean;
  /** Optional pairing note or editorial metadata */
  category?: string;
}

export interface Dish {
  id: string;
  name: string;
  italianTag?: string;
  category: CategoryId;
  description: string; // <= 140 chars
  longDescription: string;
  priceINR: number; // Integer rupees — single source of truth
  ingredients: string[];
  vegetarian: boolean;
  featured: {
    hero?: boolean;
    reel?: boolean;
    bookChapters?: BookChapterId[];
  };
  image: ImageRef;
  topDownImage?: ImageRef;
  spiceLevel?: 0 | 1 | 2 | 3;
  badge?: string;
  pairingNote?: string;
}

export interface BookChapter {
  id: BookChapterId;
  title: string;
  italianTitle: string;
  intro: string;
  categories: CategoryId[];
  heroImage: ImageRef;
}

export interface Offer {
  id: string;
  title: string;
  italianSubtitle: string;
  summary: string;
  imageRef: ImageRef;
  priceLabel?: string;
  validity?: { from?: string; to?: string };
  terms?: string;
  enabled: boolean;
  suggestedSeating?: SeatingOptionId;
}

export interface OpeningHour {
  day: string;
  open: string;
  close: string;
  closed?: boolean;
}

export interface SocialLink {
  platform: string;
  url: string;
}

export interface RestaurantConfig {
  name: string;
  tagline: string;
  italianTagline: string;
  story: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  hours: OpeningHour[] | null;
  socials: SocialLink[];
  currency: 'INR';
  dataNotice: string;
}

export type SeatingOptionId =
  | 'intimate-table'
  | 'window-seating'
  | 'family-table'
  | 'chefs-counter';

export interface SeatingOption {
  id: SeatingOptionId;
  label: string;
  italianLabel: string;
  description: string;
  minGuests: number;
  maxGuests: number;
}

export interface ReservationConfig {
  minAdvanceHours: number;
  maxAdvanceDays: number;
  slots: string[];
  closedDates: string[];
  partySize: { min: number; max: number };
  seatingOptions: SeatingOption[];
  requestNotice: string;
}

export interface GalleryStripItem {
  id: string;
  numeral: string;
  title: string;
  italianTag: string;
  description: string;
  imageRef: ImageRef;
}

export interface KitchenStep {
  id: string;
  stepNumber: string;
  title: string;
  italianTitle: string;
  caption: string;
  imageRef: ImageRef;
}

export interface AtmosphereMoment {
  id: string;
  title: string;
  italianTag: string;
  description: string;
  moodNote: string;
  imageRef: ImageRef;
  seatingId: SeatingOptionId;
}
