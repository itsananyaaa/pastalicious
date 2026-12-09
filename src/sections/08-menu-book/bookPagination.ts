import type { BookChapter, BookChapterId, Dish } from '@/data/types';
import { getBookChapterDishes, getBookChapters } from '@/lib/selectors';

export interface BookPage {
  pageNumber: number;
  chapter: BookChapter;
  isChapterLead: boolean;
  dishes: Dish[];
}

export interface BookSpread {
  spreadIndex: number;
  chapterId: BookChapterId;
  left: BookPage;
  right: BookPage | null;
}

const DISHES_PER_PAGE = 4;

/**
 * Generates deterministic menu book pages and spreads from centralized catalog data.
 * Overflowing chapters automatically paginate into additional pages.
 */
export function buildBookSpreads(): {
  pages: BookPage[];
  spreads: BookSpread[];
  chapterToSpread: Record<BookChapterId, number>;
} {
  const chapters = getBookChapters();
  const pages: BookPage[] = [];
  let pageCounter = 1;

  for (const chapter of chapters) {
    const dishes = getBookChapterDishes(chapter.id);
    if (dishes.length === 0) {
      pages.push({
        pageNumber: pageCounter++,
        chapter,
        isChapterLead: true,
        dishes: [],
      });
      continue;
    }

    for (let i = 0; i < dishes.length; i += DISHES_PER_PAGE) {
      const slice = dishes.slice(i, i + DISHES_PER_PAGE);
      pages.push({
        pageNumber: pageCounter++,
        chapter,
        isChapterLead: i === 0,
        dishes: slice,
      });
    }
  }

  const spreads: BookSpread[] = [];
  for (let i = 0; i < pages.length; i += 2) {
    const left = pages[i]!;
    const right = pages[i + 1] ?? null;
    spreads.push({
      spreadIndex: spreads.length,
      chapterId: left.chapter.id,
      left,
      right,
    });
  }

  const chapterToSpread = {} as Record<BookChapterId, number>;
  for (const spread of spreads) {
    if (chapterToSpread[spread.left.chapter.id] === undefined) {
      chapterToSpread[spread.left.chapter.id] = spread.spreadIndex;
    }
    if (spread.right && chapterToSpread[spread.right.chapter.id] === undefined) {
      chapterToSpread[spread.right.chapter.id] = spread.spreadIndex;
    }
  }

  return { pages, spreads, chapterToSpread };
}
