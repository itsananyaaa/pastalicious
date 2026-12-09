export type LegalTabId =
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'cookies'
  | 'licenses'
  | 'my-data';

export interface PolicySectionBlock {
  heading: string;
  body: string[];
}

export const LEGAL_EFFECTIVE_DATE = 'December 9, 2026';

export const PRIVACY_POLICY: PolicySectionBlock[] = [
  {
    heading: '1. Data Minimization — What We Collect & Why',
    body: [
      'Pastalicious collects strictly the minimum information required to coordinate a dining room table request:',
      '• Full Name, Email Address, and Mobile Number (+91 / 10-digit India number): used solely so our dining room team can confirm seating availability and contact you about your requested date/time.',
      '• Date, Seating Time, Party Size, Seating Zone Preference, and Optional Dietary/Seating Notes: used strictly to prepare your table.',
      'We do not collect government IDs, payment card details, precise geolocation, birthdates, or advertising profiles.',
    ],
  },
  {
    heading: '2. Zero Third-Party Tracking & SDK Audit',
    body: [
      'Pastalicious runs zero third-party analytics SDKs, ad pixels, session-replay trackers, social-media widgets, or external font/script beacons.',
      'All typography (Cormorant Garamond, DM Sans, Pinyon Script) and images are self-hosted from this origin. Reservation drafts stay locally on your device, and submitted booking requests post strictly to our first-party `/api/reservations` serverless endpoint.',
    ],
  },
  {
    heading: '3. Children & Age Eligibility',
    body: [
      'Online reservation requests may only be submitted by guests aged 18 or older, or by a minor acting with verifiable supervision and consent of a parent or legal guardian.',
      'We never knowingly market to or profile children under 18. If a parent or guardian believes a minor submitted contact details without consent, email pastalicious@gmail.co.in for immediate erasure.',
    ],
  },
  {
    heading: '4. Your Rights & Data Deletion',
    body: [
      'You can inspect and permanently erase all browser-stored reservation drafts, pre-order wishlists, and cookie consent records anytime using the "My Data & Deletion" panel in this dialog or the Footer.',
      'To request deletion or correction of any submitted reservation email inquiry, contact pastalicious@gmail.co.in or call 1234432156.',
    ],
  },
];

export const TERMS_OF_SERVICE: PolicySectionBlock[] = [
  {
    heading: '1. Reservation Requests & Availability',
    body: [
      'Submitting the reservation form sends a table request only — never an automated guarantee or paid contract. A team member confirms seating directly based on dining room capacity.',
      'Pre-order wishlist selections help our kitchen plan fresh batch preparation and do not constitute an online food order or commercial charge.',
    ],
  },
  {
    heading: '2. Menu Pricing & No Hidden Fees',
    body: [
      'All menu prices are listed in Indian Rupees (₹) clearly alongside each dish. Online booking fees, platform surcharges, and pre-order booking fees are always ₹0.',
      'Applicable statutory GST and any discretionary service charges, if levied, are presented transparently on your in-dining bill before settlement.',
    ],
  },
  {
    heading: '3. Fair Use & Dietary Care',
    body: [
      'While every kitchen effort is made to honour dietary notes and vegetarian dishes are marked clearly, shared preparation surfaces handle wheat semolina, dairy, eggs, and tree nuts. Please alert your server on arrival regarding severe allergies.',
    ],
  },
];

export const REFUND_POLICY: PolicySectionBlock[] = [
  {
    heading: '1. Zero Online Payments or Deposits',
    body: [
      'Pastalicious does not charge deposits, booking fees, or food pre-payments on this website. Because ₹0 is collected online, no cancellation penalty applies when modifying or withdrawing a table request.',
    ],
  },
  {
    heading: '2. Cancellations & Rescheduling',
    body: [
      'You may modify party size, time slot, pre-order wishlist notes, or cancel a reservation request at zero cost by calling 1234432156 or writing to pastalicious@gmail.co.in.',
    ],
  },
  {
    heading: '3. In-Dining Bill & Refund Resolution',
    body: [
      'If an issue arises during or after your meal settled in person at the Bengaluru atelier (overcharge, duplicate payment, or unsatisfactory course), please notify a manager at the table or write within 7 days to pastalicious@gmail.co.in with your bill reference for resolution or refund via your original in-restaurant payment method.',
    ],
  },
];

export const COOKIE_POLICY: PolicySectionBlock[] = [
  {
    heading: '1. Cookies vs. Local Browser Storage',
    body: [
      'Pastalicious sets zero third-party advertising, analytics, or cross-site tracking cookies.',
      'We use first-party browser storage solely on your device, split into two clear categories:',
    ],
  },
  {
    heading: '2. Strictly Essential Storage (Always Active)',
    body: [
      '• pastalicious.consent.v1 — remembers your cookie & privacy preference choice so we do not repeatedly ask you.',
      '• Accessibility & reduced-motion UI state — handled transiently in memory during your visit.',
    ],
  },
  {
    heading: '3. Optional Functional Storage (Saved Convenience)',
    body: [
      '• pastalicious.preorder.v1 — preserves your Build-Your-Table dish wishlist across page reloads.',
      '• pastalicious.reservation.v1 — preserves in-progress reservation form inputs across reloads.',
      'If you choose "Reject Non-Essential" or turn off Functional Storage, these convenience drafts are disabled and immediately cleared from localStorage.',
    ],
  },
];
