import { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { usePreorderStore } from '@/state/preorder.store';
import { BrandWordmark } from './BrandWordmark';

export const NAV_LINKS = [
  { href: '#hero', label: 'Home', sectionId: 'hero' },
  { href: '#art-of-pasta', label: 'Our Story', sectionId: 'art-of-pasta' },
  { href: '#menu-book', label: 'Menu', sectionId: 'menu-book' },
  { href: '#experience-gallery', label: 'Experience', sectionId: 'experience-gallery' },
  { href: '#reservations', label: 'Reservations', sectionId: 'reservations' },
] as const;

interface NavProps {
  activeSectionId: string;
}

export function Nav({ activeSectionId }: NavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = usePreorderStore((s) => s.items);
  const totalCount = Object.values(items).reduce((sum, q) => sum + q, 0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const isActive = (sectionId: string) => {
    if (sectionId === 'hero' && activeSectionId === 'hero') return true;
    if (sectionId === 'art-of-pasta' && activeSectionId === 'art-of-pasta') return true;
    if (sectionId === 'menu-book' && (activeSectionId === 'menu-book' || activeSectionId === 'pasta-reel')) return true;
    if (
      sectionId === 'experience-gallery' &&
      (activeSectionId === 'experience-gallery' || activeSectionId === 'atmosphere')
    )
      return true;
    if (sectionId === 'reservations' && activeSectionId === 'reservations') return true;
    return activeSectionId === sectionId;
  };

  return (
    <header
      className={[
        'fixed inset-x-0 top-0 z-40 transition-colors duration-500 ease-atelier',
        scrolled
          ? 'border-b border-[var(--border-gold-subtle)] bg-espresso/95 text-ivory shadow-warm'
          : 'bg-gradient-to-b from-espresso/85 via-espresso/45 to-transparent text-ivory',
      ].join(' ')}
    >
      <div className="mx-auto flex h-[var(--nav-height)] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
        <a href="#hero" className="py-1">
          <BrandWordmark tone="light" />
          <span className="sr-only"> — Home</span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.sectionId);
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={active ? 'location' : undefined}
                className={[
                  'relative py-2 font-sans text-xs uppercase tracking-[0.18em] transition-colors',
                  active ? 'text-gold' : 'text-ivory/85 hover:text-ivory',
                ].join(' ')}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-px bg-gold"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="#build-table"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-sm border border-[var(--border-gold-strong)] px-3.5 py-2 text-xs font-sans uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-gold/15"
          >
            <ShoppingBag className="h-4 w-4 text-gold" aria-hidden="true" />
            <span className="hidden sm:inline">My Table</span>
            <span className="sr-only">Pasta table wishlist items: </span>
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-tomato px-1.5 text-[11px] font-medium text-[var(--text-on-tomato)] tabular-nums">
              {totalCount}
            </span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-11 w-11 items-center justify-center rounded-sm border border-[var(--border-gold-subtle)] text-ivory lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[var(--border-gold-subtle)] bg-espresso px-6 py-6 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center justify-between border-b border-[var(--border-gold-subtle)] py-2 font-serif text-xl text-ivory"
              >
                <span>{link.label}</span>
                <span className="text-xs uppercase tracking-[0.2em] text-gold">→</span>
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
