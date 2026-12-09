import { ATMOSPHERE_MOMENTS, GALLERY_STRIPS, KITCHEN_STEPS } from '@/data/editorial';
import { MEDIA_MANIFEST } from '@/data/media';
import { BOOK_CHAPTERS, CATEGORY_LABELS, DISHES } from '@/data/menu';
import { OFFERS } from '@/data/offers';
import { RESERVATION_CONFIG } from '@/data/reservation.config';
import { RESTAURANT_CONFIG } from '@/data/restaurant';
import type {
  AtmosphereMoment,
  BookChapter,
  BookChapterId,
  CategoryId,
  Dish,
  GalleryStripItem,
  ImageRef,
  KitchenStep,
  MediaAsset,
  Offer,
  ReservationConfig,
  RestaurantConfig,
} from '@/data/types';

export function getDishById(id: string, catalog: readonly Dish[] = DISHES): Dish | undefined {
  return catalog.find((dish) => dish.id === id);
}

export function getDishesByCategory(
  category: CategoryId | CategoryId[],
  catalog: readonly Dish[] = DISHES,
): Dish[] {
  const categories = Array.isArray(category) ? category : [category];
  return catalog.filter((dish) => categories.includes(dish.category));
}

export function getHeroDishes(catalog: readonly Dish[] = DISHES): Dish[] {
  return catalog.filter((dish) => dish.featured.hero);
}

export function getReelDishes(catalog: readonly Dish[] = DISHES): Dish[] {
  return catalog.filter((dish) => dish.featured.reel);
}

export function getBookChapterDishes(
  chapterId: BookChapterId,
  catalog: readonly Dish[] = DISHES,
): Dish[] {
  const chapter = BOOK_CHAPTERS.find((c) => c.id === chapterId);
  if (!chapter) return [];
  return catalog.filter(
    (dish) =>
      dish.featured.bookChapters?.includes(chapterId) ||
      chapter.categories.includes(dish.category),
  );
}

export function getDessertDishes(catalog: readonly Dish[] = DISHES): Dish[] {
  return getDishesByCategory('dolci', catalog);
}

export function getDrinkDishes(catalog: readonly Dish[] = DISHES): Dish[] {
  return getDishesByCategory('beverages', catalog);
}

export interface PreorderLine {
  dish: Dish;
  quantity: number;
  lineTotalINR: number;
}

export function getPreorderLines(
  items: Record<string, number>,
  catalog: readonly Dish[] = DISHES,
): PreorderLine[] {
  const lines: PreorderLine[] = [];
  for (const [dishId, quantity] of Object.entries(items)) {
    if (quantity <= 0) continue;
    const dish = getDishById(dishId, catalog);
    if (!dish) continue;
    lines.push({
      dish,
      quantity,
      lineTotalINR: dish.priceINR * quantity,
    });
  }
  return lines;
}

export function calcPreorderTotal(
  items: Record<string, number>,
  catalog: readonly Dish[] = DISHES,
): number {
  return getPreorderLines(items, catalog).reduce((sum, line) => sum + line.lineTotalINR, 0);
}

export function getCategoryLabel(category: CategoryId): string {
  return CATEGORY_LABELS[category];
}

export function getBookChapters(): BookChapter[] {
  return BOOK_CHAPTERS;
}

export function getActiveOffers(): Offer[] {
  return OFFERS.filter((offer) => offer.enabled);
}

export function getRestaurantConfig(): RestaurantConfig {
  return RESTAURANT_CONFIG;
}

export function getReservationConfig(): ReservationConfig {
  return RESERVATION_CONFIG;
}

export function getGalleryStrips(): GalleryStripItem[] {
  return GALLERY_STRIPS;
}

export function getKitchenSteps(): KitchenStep[] {
  return KITCHEN_STEPS;
}

export function getAtmosphereMoments(): AtmosphereMoment[] {
  return ATMOSPHERE_MOMENTS;
}

export function getMediaAsset(ref: ImageRef): MediaAsset {
  return MEDIA_MANIFEST[ref] ?? {
    id: ref,
    alt: 'Pastalicious culinary photography',
    width: 960,
    height: 640,
    focalPoint: { x: 0.5, y: 0.5 },
    lqip: '',
    srcSet: {},
    defaultSrc: '',
  };
}
