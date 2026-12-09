import { lazy, useCallback, useEffect, useState } from 'react';
import { CurtainLoader } from '@/components/layout/CurtainLoader';
import { CookieConsentBanner } from '@/components/legal/CookieConsentBanner';
import { LegalHubDialog } from '@/components/legal/LegalHubDialog';
import { LazySection } from '@/components/layout/LazySection';
import { Nav } from '@/components/layout/Nav';
import { ProgressRail } from '@/components/layout/ProgressRail';
import { SkipLink } from '@/components/layout/SkipLink';
import type { BookChapterId, Dish } from '@/data/types';
import { HeroSection } from '@/sections/01-hero/HeroSection';

const BuildTableSection = lazy(() =>
  import('@/sections/02-build-table/BuildTableSection').then((m) => ({
    default: m.BuildTableSection,
  })),
);
const ArtOfPastaSection = lazy(() =>
  import('@/sections/03-art-of-pasta/ArtOfPastaSection').then((m) => ({
    default: m.ArtOfPastaSection,
  })),
);
const ExperienceGallerySection = lazy(() =>
  import('@/sections/04-experience-gallery/ExperienceGallerySection').then((m) => ({
    default: m.ExperienceGallerySection,
  })),
);
const PastaReelSection = lazy(() =>
  import('@/sections/05-pasta-reel/PastaReelSection').then((m) => ({
    default: m.PastaReelSection,
  })),
);
const DessertRoomSection = lazy(() =>
  import('@/sections/06-dessert-room/DessertRoomSection').then((m) => ({
    default: m.DessertRoomSection,
  })),
);
const DrinksSection = lazy(() =>
  import('@/sections/07-drinks/DrinksSection').then((m) => ({
    default: m.DrinksSection,
  })),
);
const MenuBookSection = lazy(() =>
  import('@/sections/08-menu-book/MenuBookSection').then((m) => ({
    default: m.MenuBookSection,
  })),
);
const InsideKitchenSection = lazy(() =>
  import('@/sections/09-inside-kitchen/InsideKitchenSection').then((m) => ({
    default: m.InsideKitchenSection,
  })),
);
const AtmosphereSection = lazy(() =>
  import('@/sections/10-atmosphere/AtmosphereSection').then((m) => ({
    default: m.AtmosphereSection,
  })),
);
const OffersSection = lazy(() =>
  import('@/sections/11-offers/OffersSection').then((m) => ({
    default: m.OffersSection,
  })),
);
const ReservationsSection = lazy(() =>
  import('@/sections/12-reservations/ReservationsSection').then((m) => ({
    default: m.ReservationsSection,
  })),
);
const FooterSection = lazy(() =>
  import('@/sections/13-footer/FooterSection').then((m) => ({
    default: m.FooterSection,
  })),
);

export function App() {
  const [activeSectionId, setActiveSectionId] = useState('hero');
  const [requestedMenuChapter, setRequestedMenuChapter] = useState<BookChapterId | null>(null);
  const [forceMenuMount, setForceMenuMount] = useState(false);

  useEffect(() => {
    const main = document.getElementById('main-content');
    if (!main) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target instanceof HTMLElement) {
          const id = visible.target.dataset.sectionId;
          if (id) setActiveSectionId(id);
        }
      },
      { threshold: [0.18, 0.4] },
    );

    const observeAll = () => {
      io.disconnect();
      main.querySelectorAll<HTMLElement>('[data-section-id]').forEach((el) => io.observe(el));
    };

    observeAll();
    const mo = new MutationObserver(observeAll);
    mo.observe(main, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  const handleJumpToMenuDish = useCallback((dish: Dish) => {
    const chapter = dish.featured.bookChapters?.[0] ?? 'signature-creations';
    setForceMenuMount(true);
    setRequestedMenuChapter(chapter);
    requestAnimationFrame(() => {
      document.getElementById('menu-book')?.scrollIntoView({ behavior: 'smooth' });
    });
  }, []);

  return (
    <div className="relative min-h-screen bg-wine text-ivory">
      <CurtainLoader />
      <div className="atelier-grain" aria-hidden="true" />
      <SkipLink />
      <Nav activeSectionId={activeSectionId} />
      <ProgressRail activeSectionId={activeSectionId} />

      <main id="main-content">
        <HeroSection onJumpToMenuDish={handleJumpToMenuDish} />
        <LazySection id="build-table" fallbackHeightClass="min-h-[80vh] bg-ivory">
          <BuildTableSection />
        </LazySection>
        <LazySection id="art-of-pasta" fallbackHeightClass="min-h-[70vh] bg-espresso">
          <ArtOfPastaSection />
        </LazySection>
        <LazySection id="experience-gallery" fallbackHeightClass="min-h-[70vh] bg-cream">
          <ExperienceGallerySection />
        </LazySection>
        <LazySection id="pasta-reel" fallbackHeightClass="min-h-[80vh] bg-wine">
          <PastaReelSection />
        </LazySection>
        <LazySection id="dessert-room" fallbackHeightClass="min-h-[75vh] bg-cherry">
          <DessertRoomSection />
        </LazySection>
        <LazySection id="drinks" fallbackHeightClass="min-h-[65vh] bg-ivory">
          <DrinksSection />
        </LazySection>
        <LazySection id="menu-book" forceMount={forceMenuMount} fallbackHeightClass="min-h-[80vh] bg-espresso">
          <MenuBookSection requestedChapter={requestedMenuChapter} />
        </LazySection>
        <LazySection id="inside-kitchen" fallbackHeightClass="min-h-[70vh] bg-espresso">
          <InsideKitchenSection />
        </LazySection>
        <LazySection id="atmosphere" fallbackHeightClass="min-h-[65vh] bg-cream">
          <AtmosphereSection />
        </LazySection>
        <LazySection id="offers" fallbackHeightClass="min-h-[70vh] bg-wine">
          <OffersSection />
        </LazySection>
        <LazySection id="reservations" fallbackHeightClass="min-h-[80vh] bg-ivory">
          <ReservationsSection />
        </LazySection>
      </main>

      <LazySection id="footer" fallbackHeightClass="min-h-[40vh] bg-espresso">
        <FooterSection />
      </LazySection>

      <CookieConsentBanner />
      <LegalHubDialog />
    </div>
  );
}
