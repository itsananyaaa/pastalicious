import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useConsentStore } from '@/state/consent.store';

/**
 * Ethical, dark-pattern-free cookie & storage notice:
 * Equal visual prominence for Reject Non-Essential and Accept All,
 * zero pre-selected optional toggles, and direct link to full policies & data controls.
 */
export function CookieConsentBanner() {
  const status = useConsentStore((s) => s.status);
  const acceptAll = useConsentStore((s) => s.acceptAll);
  const rejectNonEssential = useConsentStore((s) => s.rejectNonEssential);
  const openLegalTab = useConsentStore((s) => s.openLegalTab);

  if (status !== 'unset') return null;

  return (
    <aside
      role="region"
      aria-label="Privacy and cookie preferences"
      data-testid="cookie-consent-banner"
      className="fixed bottom-3 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 rounded-sm border border-[var(--border-gold-strong)] bg-espresso px-5 py-4 text-ivory shadow-warm lg:bottom-5 lg:left-auto lg:right-6 lg:max-w-lg lg:translate-x-0"
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-serif text-lg font-medium text-ivory">
              Your Privacy at Pastalicious
            </p>
            <p className="text-xs leading-relaxed text-cream">
              We load zero third-party analytics or ad tracking SDKs. Only essential consent memory
              and optional on-device table/reservation drafts are stored in your browser.{' '}
              <button
                type="button"
                onClick={() => openLegalTab('cookies')}
                className="font-medium text-gold underline underline-offset-4 hover:text-ivory cursor-pointer"
              >
                Cookie Policy &amp; SDK Audit
              </button>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => openLegalTab('my-data')}
            data-testid="cookie-preferences-btn"
          >
            Preferences &amp; Data
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={rejectNonEssential}
            data-testid="cookie-reject-btn"
          >
            Reject Non-Essential
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={acceptAll}
            data-testid="cookie-accept-btn"
          >
            Accept All
          </Button>
        </div>
      </div>
    </aside>
  );
}
