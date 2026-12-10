import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BookOpen, Check, ChevronLeft, ChevronRight, List, Plus } from 'lucide-react';
import { ResponsiveImage } from '@/components/media/ResponsiveImage';
import { Button } from '@/components/ui/Button';
import { PriceTag } from '@/components/ui/PriceTag';
import { VegMark } from '@/components/ui/VegMark';
import type { BookChapterId } from '@/data/types';
import { useReducedMotion } from '@/lib/motion';
import { getBookChapters } from '@/lib/selectors';
import { usePreorderStore } from '@/state/preorder.store';
import { buildBookSpreads, type BookPage } from './bookPagination';

gsap.registerPlugin(ScrollTrigger);

interface MenuBookSectionProps {
  requestedChapter?: BookChapterId | null;
}

export function MenuBookSection({ requestedChapter }: MenuBookSectionProps) {
  const chapters = useMemo(() => getBookChapters(), []);
  const { pages, spreads, chapterToSpread } = useMemo(() => buildBookSpreads(), []);
  const reducedMotion = useReducedMotion();

  const items = usePreorderStore((s) => s.items);
  const addItem = usePreorderStore((s) => s.addItem);

  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [activeSpreadIndex, setActiveSpreadIndex] = useState(0);
  const [mobilePageIndex, setMobilePageIndex] = useState(0);
  const [accessibleListOpen, setAccessibleListOpen] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const bookFrameRef = useRef<HTMLDivElement>(null);
  const leftPageWrapRef = useRef<HTMLDivElement>(null);
  const rightPageWrapRef = useRef<HTMLDivElement>(null);
  const spineShadowRef = useRef<HTMLDivElement>(null);
  const coverLeafRef = useRef<HTMLDivElement>(null);
  const flipLeafRef = useRef<HTMLDivElement>(null);
  const flipShadowRef = useRef<HTMLDivElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const mobileTrackRef = useRef<HTMLDivElement>(null);

  const BOOK_LEAD_IN = 0.09; // Stay settled on single closed cover until Menu Book stage is cleanly framed
  const BOOK_TAIL_OUT = 0.06;

  const applyCoverVisualProgress = useCallback((coverProg: number) => {
    const bookFrame = bookFrameRef.current;
    const leftPage = leftPageWrapRef.current;
    const rightPage = rightPageWrapRef.current;
    const spineShadow = spineShadowRef.current;
    const coverLeaf = coverLeafRef.current;
    if (!bookFrame || !leftPage || !rightPage || !spineShadow || !coverLeaf) return;

    // When closed (0), shift right-half cover -25% so the closed hardcover sits centered; at open (1), center 2-page spread at 0%
    const shiftPct = -25 * (1 - coverProg);
    bookFrame.style.transform = `translate3d(${shiftPct.toFixed(2)}%, 0, 0)`;

    const coverDeg = -180 * coverProg;
    coverLeaf.style.transform = `rotateY(${coverDeg.toFixed(2)}deg)`;
    const coverOpacity = coverProg >= 0.96 ? Math.max(0, 1 - (coverProg - 0.96) / 0.04) : 1;
    coverLeaf.style.opacity = coverOpacity.toFixed(2);
    coverLeaf.style.pointerEvents = coverProg > 0.35 ? 'none' : 'auto';

    if (coverProg <= 0.015) {
      rightPage.style.opacity = '0';
      rightPage.style.visibility = 'hidden';
      rightPage.style.pointerEvents = 'none';
    } else {
      rightPage.style.opacity = '1';
      rightPage.style.visibility = 'visible';
      rightPage.style.pointerEvents = coverProg >= 0.85 ? 'auto' : 'none';
    }

    if (coverProg <= 0.5) {
      leftPage.style.opacity = '0';
      leftPage.style.visibility = 'hidden';
      leftPage.style.pointerEvents = 'none';
      spineShadow.style.opacity = '0';
    } else {
      const reveal = Math.min(1, (coverProg - 0.5) / 0.4);
      leftPage.style.opacity = reveal.toFixed(2);
      leftPage.style.visibility = 'visible';
      leftPage.style.pointerEvents = coverProg >= 0.9 ? 'auto' : 'none';
      spineShadow.style.opacity = Math.min(1, (coverProg - 0.5) / 0.45).toFixed(2);
    }
  }, []);

  useEffect(() => {
    const update = () => setIsDesktop(window.innerWidth >= 1024);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (isDesktop && reducedMotion) {
      applyCoverVisualProgress(isBookOpen ? 1 : 0);
    }
  }, [applyCoverVisualProgress, isBookOpen, isDesktop, reducedMotion]);

  // Desktop scroll-driven 3D cover open + sequential leaf flips (<= 500vh wrapper)
  useEffect(() => {
    if (!isDesktop || reducedMotion) return;
    const wrapper = wrapperRef.current;
    const flipLeaf = flipLeafRef.current;
    const flipShadow = flipShadowRef.current;
    if (!wrapper || !flipLeaf || !flipShadow) return;

    applyCoverVisualProgress(0);
    const totalStages = spreads.length + 1; // stage 0..1 = cover open; subsequent = spreads

    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: wrapper,
        start: 'top 76px',
        end: 'bottom bottom',
        scrub: 0.45,
        onUpdate: (self) => {
          const rawP = self.progress;
          const p = Math.max(0, Math.min(1, (rawP - BOOK_LEAD_IN) / (1 - BOOK_LEAD_IN - BOOK_TAIL_OUT)));
          const stageFloat = p * totalStages;

          if (stageFloat <= 1) {
            const coverProg = Math.max(0, Math.min(1, stageFloat));
            applyCoverVisualProgress(coverProg);
            setIsBookOpen(coverProg >= 0.85);
            setActiveSpreadIndex(0);
            flipLeaf.style.opacity = '0';
            flipShadow.style.opacity = '0';
            return;
          }

          applyCoverVisualProgress(1);
          setIsBookOpen(true);

          const spreadFloat = Math.min(spreads.length - 0.001, stageFloat - 1);
          const baseIdx = Math.floor(spreadFloat);
          const localFrac = spreadFloat - baseIdx;

          // Keep resting spread index snapped so resting text is crisp & flat
          setActiveSpreadIndex(localFrac > 0.55 && baseIdx + 1 < spreads.length ? baseIdx + 1 : baseIdx);

          // Animate 3D leaf turnover ONLY during transition window (0.08..0.92)
          if (localFrac > 0.08 && localFrac < 0.92 && baseIdx + 1 < spreads.length) {
            const turnNorm = (localFrac - 0.08) / 0.84;
            const rotY = -180 * turnNorm;
            const bendSkew = Math.sin(turnNorm * Math.PI) * 2.5;
            flipLeaf.style.opacity = '1';
            flipLeaf.style.transform = `rotateY(${rotY.toFixed(2)}deg) skewY(${bendSkew.toFixed(2)}deg)`;
            flipShadow.style.opacity = `${(Math.sin(turnNorm * Math.PI) * 0.45).toFixed(2)}`;
          } else {
            flipLeaf.style.opacity = '0';
            flipShadow.style.opacity = '0';
          }
        },
      });
      stRef.current = st;
    }, wrapper);

    const rafRefresh = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(rafRefresh);
      stRef.current = null;
      ctx.revert();
    };
  }, [applyCoverVisualProgress, isDesktop, reducedMotion, spreads.length]);

  const scrollToStage = useCallback(
    (stageFloat: number) => {
      if (!isDesktop || reducedMotion || !stRef.current) return;
      const totalStages = spreads.length + 1;
      const stageProgress = Math.max(0, Math.min(0.98, stageFloat / totalStages));
      const progress =
        stageFloat <= 0
          ? 0
          : BOOK_LEAD_IN + stageProgress * (1 - BOOK_LEAD_IN - BOOK_TAIL_OUT);
      const y = stRef.current.start + (stRef.current.end - stRef.current.start) * progress;
      window.scrollTo({ top: y, behavior: 'smooth' });
    },
    [isDesktop, reducedMotion, spreads.length],
  );

  const jumpToChapter = useCallback(
    (chapterId: BookChapterId) => {
      const targetSpread = chapterToSpread[chapterId] ?? 0;
      setIsBookOpen(true);
      setActiveSpreadIndex(targetSpread);

      const targetPageIdx = pages.findIndex((p) => p.chapter.id === chapterId);
      if (targetPageIdx >= 0) {
        setMobilePageIndex(targetPageIdx);
        const card = mobileTrackRef.current?.children[targetPageIdx] as HTMLElement | undefined;
        card?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
      }

      scrollToStage(targetSpread + 1.08);
    },
    [chapterToSpread, pages, reducedMotion, scrollToStage],
  );

  // Sync external chapter jump (e.g. Hero "View in menu")
  useEffect(() => {
    if (requestedChapter) {
      jumpToChapter(requestedChapter);
    }
  }, [jumpToChapter, requestedChapter]);

  const activeSpread = spreads[activeSpreadIndex] ?? spreads[0]!;

  const renderPageContent = (page: BookPage | null, side: 'left' | 'right') => {
    if (!page) {
      return (
        <div className="flex h-full flex-col items-center justify-center p-8 text-center">
          <p className="font-script-accent text-[var(--text-gold-on-light)]">Buon Appetito</p>
          <p className="mt-2 max-w-xs text-sm text-[var(--text-on-light-muted)]">
            Ask your server about seasonal cellar pairings and house-made condiments.
          </p>
        </div>
      );
    }

    return (
      <div className="flex h-full flex-col justify-between p-4 lg:p-6 text-espresso">
        <div>
          <div className="flex items-center justify-between border-b border-[var(--border-gold-subtle)] pb-2">
            <span className="text-[11px] font-sans uppercase tracking-[0.18em] text-[var(--text-gold-on-light)]">
              {page.chapter.title}
            </span>
            <span className="font-serif text-sm text-[var(--text-gold-on-light)] tabular-nums">
              p. {String(page.pageNumber).padStart(2, '0')}
            </span>
          </div>

          {page.isChapterLead && (
            <div className="mt-2.5 flex items-center gap-3 border-b border-[var(--border-dark-subtle)] pb-2.5">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-sm border border-[var(--border-gold-subtle)]">
                <ResponsiveImage
                  imageRef={page.chapter.heroImage}
                  alt={page.chapter.title}
                  sizes="96px"
                  className="h-full w-full"
                />
              </div>
              <div>
                <p className="font-script-accent text-[var(--text-gold-on-light)]">
                  {page.chapter.italianTitle}
                </p>
                <p className="mt-0.5 text-xs leading-snug text-[var(--text-on-light-muted)]">
                  {page.chapter.intro}
                </p>
              </div>
            </div>
          )}

          <ul className="mt-2.5 divide-y divide-[var(--border-dark-subtle)]">
            {page.dishes.map((dish) => {
              const count = items[dish.id] ?? 0;
              return (
                <li key={dish.id} className="py-2 first:pt-0.5 last:pb-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-lg font-medium text-espresso">
                          {dish.name}
                        </h3>
                        <VegMark vegetarian={dish.vegetarian} surface="light" showLabel={false} />
                      </div>
                      <p className="mt-0.5 text-[15px] md:text-xs leading-snug text-[var(--text-on-light-muted)]">
                        {dish.description}
                      </p>
                      <p className="mt-1 text-[11px] italic text-[var(--text-gold-on-light)]">
                        {dish.ingredients.slice(0, 4).join(' · ')}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <PriceTag priceINR={dish.priceINR} className="text-base text-espresso" />
                      <button
                        type="button"
                        onClick={() => addItem(dish.id, 1)}
                        aria-label={`Add ${dish.name} to table`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-sm border border-[var(--border-gold-strong)] px-2.5 py-1 text-[11px] font-sans uppercase tracking-[0.1em] text-espresso transition-colors hover:bg-tomato hover:text-[var(--text-on-tomato)] hover:border-tomato cursor-pointer"
                      >
                        {count > 0 ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Table ({count})
                          </>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            Add
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <p
          className={[
            'mt-2 border-t border-[var(--border-gold-subtle)] pt-1.5 text-[10px] uppercase tracking-[0.16em] text-[var(--text-on-light-muted)]',
            side === 'right' ? 'text-right' : 'text-left',
          ].join(' ')}
        >
          Hand-rolled daily · Pastalicious Atelier
        </p>
      </div>
    );
  };

  return (
    <section
      id="menu-book"
      data-section-id="menu-book"
      aria-labelledby="menu-book-heading"
      className="bg-gradient-to-b from-espresso via-wine to-espresso relative w-full text-ivory"
    >
      {/* Desktop 3D Book Stage (<= 500vh) */}
      <div
        ref={wrapperRef}
        className={isDesktop && !reducedMotion ? 'relative h-[420vh] w-full' : 'py-20'}
      >
        <div
          className={
            isDesktop && !reducedMotion
              ? 'sticky top-[var(--nav-height)] flex h-[calc(100dvh-var(--nav-height))] w-full flex-col justify-center overflow-hidden py-3 lg:py-4'
              : 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-10'
          }
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
            {/* Header + Accessible Non-Scroll Menu Toggle */}
            <div className="flex flex-col gap-3 border-b border-[var(--border-gold-subtle)] pb-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-script-accent text-gold">Il Libro del Menu</p>
                <h2 id="menu-book-heading" className="mt-1 font-serif text-h2 text-ivory">
                  The Menu Book
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  aria-expanded={accessibleListOpen}
                  aria-controls="accessible-menu-list"
                  onClick={() => setAccessibleListOpen((prev) => !prev)}
                >
                  <List className="h-4 w-4" aria-hidden="true" />
                  {accessibleListOpen ? 'Close menu list' : 'Open menu list'}
                </Button>
              </div>
            </div>

            {/* Chapter ribbons / jump tabs */}
            <div
              role="tablist"
              aria-label="Menu book chapters"
              className="mt-3 flex flex-wrap gap-2"
            >
              {chapters.map((ch) => {
                const active = activeSpread.chapterId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => jumpToChapter(ch.id)}
                    className={[
                      'min-h-[40px] rounded-sm border px-3.5 py-1.5 text-xs font-sans uppercase tracking-[0.14em] transition-colors cursor-pointer',
                      active
                        ? 'border-gold bg-tomato text-[var(--text-on-tomato)]'
                        : 'border-[var(--border-gold-subtle)] bg-espresso/75 text-cream hover:border-gold',
                    ].join(' ')}
                  >
                    {ch.title}
                  </button>
                );
              })}
            </div>

            {/* Desktop Open Book Spread (shows ONLY single centered leather cover first until opened) */}
            {isDesktop ? (
              <div
                data-testid="menu-book-stage"
                data-book-open={isBookOpen ? 'true' : 'false'}
                className="relative mx-auto mt-3 max-w-5xl"
                style={{ perspective: '2200px' }}
              >
                <div
                  ref={bookFrameRef}
                  className="relative grid h-[clamp(420px,62dvh,540px)] grid-cols-2"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Center Spine Shadow (invisible when closed) */}
                  <div
                    ref={spineShadowRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-espresso/20 to-transparent opacity-0"
                  />

                  {/* Left Resting Page (stays hidden until cover swings past 90 deg) */}
                  <div
                    ref={leftPageWrapRef}
                    className="relative z-10 h-full overflow-hidden rounded-l-sm border-y-2 border-l-2 border-r border-gold/50 bg-ivory shadow-[0_28px_60px_-14px_rgba(10,4,5,0.85)]"
                  >
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-20">
                      <ResponsiveImage
                        imageRef="texture-archival-paper"
                        alt=""
                        decorative
                        sizes="520px"
                        className="h-full w-full"
                      />
                    </div>
                    <div className="relative z-10 h-full">{renderPageContent(activeSpread.left, 'left')}</div>
                  </div>

                  {/* Right Resting Page (concealed behind front cover when closed) */}
                  <div
                    ref={rightPageWrapRef}
                    className="relative z-10 h-full overflow-hidden rounded-r-sm border-y-2 border-r-2 border-gold/50 bg-ivory shadow-[0_28px_60px_-14px_rgba(10,4,5,0.85)]"
                  >
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-20">
                      <ResponsiveImage
                        imageRef="texture-archival-paper"
                        alt=""
                        decorative
                        sizes="520px"
                        className="h-full w-full"
                      />
                    </div>
                    <div className="relative z-10 h-full">{renderPageContent(activeSpread.right, 'right')}</div>
                  </div>

                  {/* Animated 3D Turning Leaf Overlay (hidden when spread is settled at rest) */}
                  {!reducedMotion && (
                    <div
                      ref={flipLeafRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 z-20 w-1/2 origin-left rounded-r-sm bg-ivory shadow-warm opacity-0"
                      style={{
                        transformStyle: 'preserve-3d',
                        backfaceVisibility: 'hidden',
                      }}
                    >
                      <div className="h-full w-full border-l border-gold/40 bg-cream/60" />
                    </div>
                  )}

                  {/* Cast shadow under flipping leaf */}
                  <div
                    ref={flipShadowRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-espresso/50 via-transparent to-transparent opacity-0"
                  />

                  {/* Single Centered Front Cover rotating from 0 -> -180deg around center spine */}
                  <div
                    ref={coverLeafRef}
                    data-testid="menu-book-cover"
                    className="absolute inset-y-0 right-0 z-30 w-1/2 origin-left"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    {/* Front Burgundy Leather Cover Face */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsBookOpen(true);
                        setActiveSpreadIndex(0);
                        scrollToStage(1.08);
                      }}
                      aria-label="Open La Carta menu book"
                      className="absolute inset-0 flex w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-r-sm border-2 border-l-4 border-gold/65 bg-wine p-10 text-center shadow-[0_32px_70px_-14px_rgba(10,4,5,0.88)]"
                      style={{
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                      }}
                    >
                      <div className="pointer-events-none absolute inset-0 opacity-45">
                        <ResponsiveImage
                          imageRef="texture-leather-cover"
                          alt=""
                          decorative
                          sizes="520px"
                          className="h-full w-full"
                        />
                      </div>
                      <div className="relative z-10 border border-gold/70 px-8 py-12">
                        <BookOpen className="mx-auto h-8 w-8 text-gold" aria-hidden="true" />
                        <p className="mt-4 font-script-accent text-gold">Pastalicious</p>
                        <p className="mt-2 font-serif text-3xl text-ivory">La Carta</p>
                        <p className="mt-4 text-xs uppercase tracking-[0.22em] text-cream/90">
                          Scroll or click to open
                        </p>
                      </div>
                    </button>

                    {/* Inside Front Cover Endpaper (briefly visible during 90->180deg swing) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-l-sm border-2 border-gold/50 bg-cream p-10 text-center"
                      style={{
                        transform: 'rotateY(180deg)',
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                      }}
                    >
                      <div className="border border-[var(--border-gold-subtle)] px-8 py-10">
                        <p className="font-script-accent text-[var(--text-gold-on-light)]">
                          Fatta a mano
                        </p>
                        <p className="mt-2 font-serif text-xl text-espresso">
                          Pastalicious Atelier
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Explicit Spread Controls (works for reduced-motion, keyboard, & direct clicks) */}
                <div className="mt-5 flex items-center justify-between text-xs uppercase tracking-[0.16em] text-cream">
                  <span>
                    {isBookOpen
                      ? `Spread ${activeSpreadIndex + 1} of ${spreads.length}`
                      : 'Front Cover · La Carta'}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!isBookOpen}
                      onClick={() => {
                        if (!isBookOpen) return;
                        if (activeSpreadIndex === 0) {
                          setIsBookOpen(false);
                          scrollToStage(0);
                          return;
                        }
                        const prev = Math.max(0, activeSpreadIndex - 1);
                        setActiveSpreadIndex(prev);
                        scrollToStage(prev + 1.08);
                      }}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      {isBookOpen && activeSpreadIndex === 0 ? 'Close cover' : 'Prev spread'}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={isBookOpen && activeSpreadIndex >= spreads.length - 1}
                      onClick={() => {
                        if (!isBookOpen) {
                          setIsBookOpen(true);
                          setActiveSpreadIndex(0);
                          scrollToStage(1.08);
                          return;
                        }
                        const next = Math.min(spreads.length - 1, activeSpreadIndex + 1);
                        setActiveSpreadIndex(next);
                        scrollToStage(next + 1.08);
                      }}
                    >
                      {isBookOpen ? 'Next spread' : 'Open menu'}
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              /* Mobile Single-Page Viewer (15px+ type, static leather accent, horizontal swipe) */
              <div className="mt-6">
                <div className="mb-4 flex items-center justify-between rounded-sm border border-[var(--border-gold-strong)] bg-wine px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 overflow-hidden rounded-sm border border-gold/60">
                      <ResponsiveImage
                        imageRef="texture-leather-cover"
                        alt=""
                        decorative
                        sizes="60px"
                        className="h-full w-full"
                      />
                    </div>
                    <div>
                      <p className="font-serif text-lg text-ivory">La Carta · Pastalicious</p>
                      <p className="text-xs text-cream">
                        Page {mobilePageIndex + 1} of {pages.length}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous menu page"
                      disabled={mobilePageIndex <= 0}
                      onClick={() => {
                        const prev = Math.max(0, mobilePageIndex - 1);
                        setMobilePageIndex(prev);
                        (mobileTrackRef.current?.children[prev] as HTMLElement | undefined)?.scrollIntoView({
                          behavior: 'smooth',
                          inline: 'center',
                          block: 'nearest',
                        });
                      }}
                      className="flex h-11 w-11 items-center justify-center rounded-sm border border-[var(--border-gold-strong)] text-ivory disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next menu page"
                      disabled={mobilePageIndex >= pages.length - 1}
                      onClick={() => {
                        const next = Math.min(pages.length - 1, mobilePageIndex + 1);
                        setMobilePageIndex(next);
                        (mobileTrackRef.current?.children[next] as HTMLElement | undefined)?.scrollIntoView({
                          behavior: 'smooth',
                          inline: 'center',
                          block: 'nearest',
                        });
                      }}
                      className="flex h-11 w-11 items-center justify-center rounded-sm border border-[var(--border-gold-strong)] text-ivory disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div
                  ref={mobileTrackRef}
                  onScroll={() => {
                    const el = mobileTrackRef.current;
                    if (!el) return;
                    const idx = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
                    setMobilePageIndex(Math.max(0, Math.min(pages.length - 1, idx)));
                  }}
                  className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scrollbar-none"
                >
                  {pages.map((page) => (
                    <div
                      key={page.pageNumber}
                      className="w-full shrink-0 snap-center rounded-sm border border-[var(--border-gold-strong)] bg-ivory shadow-warm"
                    >
                      {renderPageContent(page, 'left')}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Accessible semantic non-scroll full menu list */}
      {accessibleListOpen && (
        <div
          id="accessible-menu-list"
          className="mx-auto max-w-7xl border-t border-[var(--border-gold-strong)] bg-ivory px-4 py-12 text-espresso sm:px-6 lg:px-10"
        >
          <h3 className="font-serif text-h3 text-espresso">
            Complete Printable &amp; Accessible Menu List
          </h3>
          <div className="mt-8 grid gap-10 md:grid-cols-2">
            {chapters.map((chapter) => {
              const chPages = pages.filter((p) => p.chapter.id === chapter.id);
              const chDishes = chPages.flatMap((p) => p.dishes);
              return (
                <div key={chapter.id} className="space-y-4">
                  <div className="border-b border-[var(--border-gold-strong)] pb-2">
                    <h4 className="font-serif text-2xl text-espresso">{chapter.title}</h4>
                    <p className="text-xs italic text-[var(--text-on-light-muted)]">
                      {chapter.intro}
                    </p>
                  </div>
                  <ul className="space-y-3">
                    {chDishes.map((dish) => (
                      <li key={`${chapter.id}-${dish.id}`} className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-espresso">{dish.name}</span>
                            <VegMark vegetarian={dish.vegetarian} surface="light" />
                          </div>
                          <p className="text-sm text-[var(--text-on-light-muted)]">
                            {dish.description}
                          </p>
                        </div>
                        <PriceTag priceINR={dish.priceINR} className="text-base text-espresso shrink-0" />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
