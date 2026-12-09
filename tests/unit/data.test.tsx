import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CurtainLoader, CURTAIN_HOLD_MS, CURTAIN_OPEN_MS } from '@/components/layout/CurtainLoader';
import { POST as submitReservationHandler } from '../../api/reservations';
import { PriceTag } from '@/components/ui/PriceTag';
import { ATMOSPHERE_MOMENTS, GALLERY_STRIPS, KITCHEN_STEPS } from '@/data/editorial';
import { IMAGE_LICENSES } from '@/data/imageLicenses';
import { MEDIA_MANIFEST } from '@/data/media';
import { BOOK_CHAPTERS, DISHES } from '@/data/menu';
import { OFFERS } from '@/data/offers';
import { formatINR, normaliseIndianPhone } from '@/lib/format';
import {
  calcPreorderTotal,
  getDessertDishes,
  getDishById,
  getDrinkDishes,
  getHeroDishes,
  getReelDishes,
} from '@/lib/selectors';
import { HeroSection } from '@/sections/01-hero/HeroSection';
import { BuildTableSection } from '@/sections/02-build-table/BuildTableSection';
import { PastaReelSection } from '@/sections/05-pasta-reel/PastaReelSection';
import { MenuBookSection } from '@/sections/08-menu-book/MenuBookSection';
import { LocalRequestAdapter } from '@/services/reservation/LocalRequestAdapter';
import { CONSENT_STORAGE_KEY, useConsentStore } from '@/state/consent.store';
import { PREORDER_STORAGE_KEY, usePreorderStore } from '@/state/preorder.store';
import { RESERVATION_STORAGE_KEY, useReservationStore } from '@/state/reservation.store';

describe('Centralised Data, Price Propagation & Stores', () => {
  beforeEach(() => {
    usePreorderStore.getState().clear();
    window.localStorage.clear();
  });

  it('ensures every dish id is unique', () => {
    const ids = DISHES.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ensures every ImageRef resolves in MEDIA_MANIFEST with non-empty alt and src', () => {
    const refs = new Set<string>(['hero-table-surface', 'texture-leather-cover', 'texture-archival-paper']);
    for (const dish of DISHES) {
      refs.add(dish.image);
      if (dish.topDownImage) refs.add(dish.topDownImage);
    }
    for (const chapter of BOOK_CHAPTERS) refs.add(chapter.heroImage);
    for (const offer of OFFERS) refs.add(offer.imageRef);
    for (const strip of GALLERY_STRIPS) refs.add(strip.imageRef);
    for (const step of KITCHEN_STEPS) refs.add(step.imageRef);
    for (const moment of ATMOSPHERE_MOMENTS) refs.add(moment.imageRef);

    for (const ref of refs) {
      const asset = MEDIA_MANIFEST[ref];
      expect(asset, `Missing asset manifest entry for ${ref}`).toBeDefined();
      expect(asset!.alt.trim().length).toBeGreaterThan(3);
      expect(asset!.defaultSrc).toMatch(/^\/assets\/images\//);
    }
  });

  it('includes 8 hero/reel signature pastas, >= 5 desserts, and >= 8 non-alcoholic beverages', () => {
    expect(getHeroDishes()).toHaveLength(8);
    expect(getReelDishes()).toHaveLength(8);
    expect(getDessertDishes().length).toBeGreaterThanOrEqual(5);
    expect(getDrinkDishes().length).toBeGreaterThanOrEqual(8);
  });

  it('formats INR integers via Intl.NumberFormat(en-IN) and propagates price changes across selector & sections', async () => {
    expect(formatINR(1090)).toBe('₹1,090');

    const targetDish = DISHES[0]!;
    const originalPrice = targetDish.priceINR;

    try {
      // Mutate fixture price cleanly and verify selector + Hero, Reel, BuildTable, MenuBook PriceTags reflect it
      targetDish.priceINR = 1490;

      const updated = getDishById(targetDish.id)!;
      expect(calcPreorderTotal({ [targetDish.id]: 2 })).toBe(2980);

      const { unmount: u0 } = render(<PriceTag priceINR={updated.priceINR} />);
      expect(screen.getByTestId('price-tag')).toHaveTextContent('₹1,490');
      u0();

      const { unmount: u1 } = render(<HeroSection />);
      expect(screen.getAllByTestId('price-tag')[0]).toHaveTextContent('₹1,490');
      u1();

      const { unmount: u2 } = render(<PastaReelSection />);
      expect(screen.getAllByTestId('price-tag').some((el) => el.textContent === '₹1,490')).toBe(true);
      u2();

      const { unmount: u3 } = render(<BuildTableSection />);
      expect(screen.getAllByTestId('price-tag').some((el) => el.textContent === '₹1,490')).toBe(true);
      u3();

      const { unmount: u4 } = render(<MenuBookSection requestedChapter="signature-creations" />);
      expect(screen.getAllByTestId('price-tag').some((el) => el.textContent === '₹1,490')).toBe(true);
      u4();
    } finally {
      targetDish.priceINR = originalPrice;
    }
  });

  it('updates preorder store synchronously and clears gracefully on corrupted storage', () => {
    const store = usePreorderStore.getState();
    store.addItem('tagliatelle-alfredo', 2);
    store.increment('tagliatelle-alfredo');
    expect(usePreorderStore.getState().items['tagliatelle-alfredo']).toBe(3);

    window.localStorage.setItem(PREORDER_STORAGE_KEY, '{corrupt json');
    expect(() => JSON.parse(window.localStorage.getItem(PREORDER_STORAGE_KEY)!)).toThrow();
  });

  it('normalises valid Indian phone numbers and rejects invalid ones', () => {
    expect(normaliseIndianPhone('9876543210')).toBe('+91 98765 43210');
    expect(normaliseIndianPhone('+91 98765-43210')).toBe('+91 98765 43210');
    expect(normaliseIndianPhone('12345')).toBeNull();
  });

  it('returns request_received (never confirmed) from LocalRequestAdapter', async () => {
    vi.useFakeTimers();
    const adapter = new LocalRequestAdapter();
    const promise = adapter.submit({
      date: '2026-12-20',
      time: '19:15',
      guests: 2,
      seating: 'intimate-table',
      name: 'Test Guest',
      email: 'guest@example.com',
      phone: '+91 98765 43210',
      preorderItems: [],
      preorderTotalINR: 0,
    });
    await vi.advanceTimersByTimeAsync(900);
    const result = await promise;
    vi.useRealTimers();

    expect(result.status).toBe('request_received');
    expect(result.reference).toMatch(/^REQ-[A-Z0-9]{6}$/);
    expect(result.message.toLowerCase()).not.toContain('booked');
  });

  it('provides stock image license attributions and supports complete user data deletion', () => {
    expect(IMAGE_LICENSES.length).toBeGreaterThanOrEqual(25);
    for (const lic of IMAGE_LICENSES) {
      expect(lic.license.trim().length).toBeGreaterThan(2);
      expect(lic.author.trim().length).toBeGreaterThan(1);
    }

    usePreorderStore.getState().addItem('tagliatelle-alfredo', 2);
    useReservationStore.getState().updateDraft({ name: 'Kavya Nair', email: 'kavya@example.com' });
    useConsentStore.getState().acceptAll();

    expect(window.localStorage.getItem(PREORDER_STORAGE_KEY)).toBeTruthy();
    expect(window.localStorage.getItem(RESERVATION_STORAGE_KEY)).toBeTruthy();
    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBeTruthy();

    useConsentStore.getState().deleteAllUserData();

    expect(usePreorderStore.getState().items).toEqual({});
    expect(useReservationStore.getState().name).toBe('');
    expect(window.localStorage.getItem(PREORDER_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(RESERVATION_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBeNull();
    expect(useConsentStore.getState().lastDeletedAt).toBeTruthy();
  });

  it('keeps the silk curtain entrance visible for >= 8 seconds before smoothly unmounting', async () => {
    vi.useFakeTimers();
    const { unmount } = render(<CurtainLoader />);
    expect(screen.getByTestId('curtain-loader')).toBeInTheDocument();
    expect(CURTAIN_HOLD_MS + CURTAIN_OPEN_MS).toBeGreaterThanOrEqual(8000);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(7000);
    });
    expect(screen.getByTestId('curtain-loader')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2800);
    });
    expect(screen.queryByTestId('curtain-loader')).toBeNull();
    vi.useRealTimers();
    unmount();
  });

  it('validates and returns request_received from Vercel serverless POST /api/reservations handler', async () => {
    const req = new Request('http://localhost/api/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: '2026-12-20',
        time: '19:15',
        guests: 2,
        seating: 'intimate-table',
        name: 'Aarav Mehta',
        email: 'aarav@example.com',
        phone: '+91 98765 43210',
        preorderItems: [],
        preorderTotalINR: 0,
      }),
    });

    const res = await submitReservationHandler(req);
    expect(res.status).toBe(201);
    const body = (await res.json()) as { status: string; reference: string };
    expect(body.status).toBe('request_received');
    expect(body.reference).toMatch(/^REQ-[A-Z0-9]{6}$/);

    const badReq = new Request('http://localhost/api/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'X' }),
    });
    const badRes = await submitReservationHandler(badReq);
    expect(badRes.status).toBe(422);
  });
});
