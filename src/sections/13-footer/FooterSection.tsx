import { useMemo } from 'react';
import { BrandWordmark } from '@/components/layout/BrandWordmark';
import { NAV_LINKS } from '@/components/layout/Nav';
import { Button } from '@/components/ui/Button';
import { getRestaurantConfig } from '@/lib/selectors';

export function FooterSection() {
  const restaurant = useMemo(() => getRestaurantConfig(), []);
  const currentYear = new Date().getFullYear();

  return (
    <footer
      id="footer"
      className="nocturne-surface-espresso border-t border-[var(--border-gold-strong)] pt-20 pb-24 text-ivory md:pb-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid gap-12 border-b border-[var(--border-gold-subtle)] pb-14 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <BrandWordmark tone="light" />
            <p className="mt-4 text-sm leading-relaxed text-cream/90">
              {restaurant.story}
            </p>
            <div className="mt-6">
              <Button
                size="sm"
                variant="primary"
                onClick={() =>
                  document.getElementById('reservations')?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                Request a Table
              </Button>
            </div>
          </div>

          {/* Navigation Links */}
          <div>
            <p className="text-xs font-sans uppercase tracking-[0.18em] text-gold">
              Explore
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex min-h-[36px] items-center text-cream transition-colors hover:text-gold"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Dining Hours */}
          <div>
            <p className="text-xs font-sans uppercase tracking-[0.18em] text-gold">
              Dining Hours
            </p>
            {restaurant.hours && restaurant.hours.length > 0 ? (
              <ul className="mt-4 space-y-2.5 text-sm text-cream">
                {restaurant.hours.map((entry) => (
                  <li key={entry.day} className="flex flex-col">
                    <span className="font-medium text-ivory">{entry.day}</span>
                    <span className="text-xs text-cream/80">
                      {entry.closed ? 'Closed' : `${entry.open} – ${entry.close}`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-cream/80">Hours to be announced</p>
            )}
          </div>

          {/* Venue & Contact Placeholders */}
          <div>
            <p className="text-xs font-sans uppercase tracking-[0.18em] text-gold">
              Atelier Desk
            </p>
            <dl className="mt-4 space-y-3 text-sm text-cream">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-cream/70">
                  Address
                </dt>
                <dd>{restaurant.address ?? 'Address to be announced'}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-cream/70">
                  Telephone
                </dt>
                <dd>{restaurant.phone ?? 'Reservation desk phone to be announced'}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-cream/70">
                  Email
                </dt>
                <dd>{restaurant.email ?? 'Hospitality email to be announced'}</dd>
              </div>
            </dl>

            {restaurant.socials.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {restaurant.socials.map((soc) => (
                  <a
                    key={soc.platform}
                    href={soc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs uppercase tracking-[0.14em] text-gold underline underline-offset-4 hover:text-ivory"
                  >
                    {soc.platform}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 text-xs text-cream/75 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {currentYear} {restaurant.name}. All rights reserved.
          </p>
          {restaurant.dataNotice && <p>{restaurant.dataNotice}</p>}
        </div>
      </div>
    </footer>
  );
}
