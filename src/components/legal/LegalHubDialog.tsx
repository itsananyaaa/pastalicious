import { useEffect, useMemo, useRef } from 'react';
import { CheckCircle2, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { IMAGE_LICENSES } from '@/data/imageLicenses';
import {
  COOKIE_POLICY,
  LEGAL_EFFECTIVE_DATE,
  PRIVACY_POLICY,
  REFUND_POLICY,
  TERMS_OF_SERVICE,
  type LegalTabId,
} from '@/data/legal';
import { activateFocusTrap } from '@/lib/a11y';
import { getPreorderLines, getRestaurantConfig } from '@/lib/selectors';
import { CONSENT_STORAGE_KEY, useConsentStore } from '@/state/consent.store';
import { PREORDER_STORAGE_KEY, usePreorderStore } from '@/state/preorder.store';
import { RESERVATION_STORAGE_KEY, useReservationStore } from '@/state/reservation.store';

const TABS: { id: LegalTabId; label: string }[] = [
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Service' },
  { id: 'refund', label: 'Refund Policy' },
  { id: 'cookies', label: 'Cookie Policy & SDKs' },
  { id: 'licenses', label: 'Image Licenses' },
  { id: 'my-data', label: 'My Data & Deletion' },
];

export function LegalHubDialog() {
  const activeTab = useConsentStore((s) => s.activeLegalTab);
  const openLegalTab = useConsentStore((s) => s.openLegalTab);
  const closeLegalDialog = useConsentStore((s) => s.closeLegalDialog);
  const status = useConsentStore((s) => s.status);
  const functionalDrafts = useConsentStore((s) => s.functionalDrafts);
  const setFunctionalDrafts = useConsentStore((s) => s.setFunctionalDrafts);
  const deleteAllUserData = useConsentStore((s) => s.deleteAllUserData);
  const lastDeletedAt = useConsentStore((s) => s.lastDeletedAt);

  const items = usePreorderStore((s) => s.items);
  const resDraft = useReservationStore();
  const restaurant = useMemo(() => getRestaurantConfig(), []);
  const preorderCount = useMemo(
    () => getPreorderLines(items).reduce((s, l) => s + l.quantity, 0),
    [items],
  );

  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeTab || !panelRef.current) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const release = activateFocusTrap(panelRef.current, closeLegalDialog, document.activeElement as HTMLElement | null);
    return () => {
      document.body.style.overflow = prevOverflow;
      release();
    };
  }, [activeTab, closeLegalDialog]);

  if (!activeTab) return null;

  const renderPolicyBlocks = (blocks: typeof PRIVACY_POLICY) => (
    <div className="space-y-5">
      {blocks.map((block) => (
        <section key={block.heading} className="space-y-2 border-b border-[var(--border-gold-subtle)] pb-4 last:border-none">
          <h4 className="font-serif text-xl font-medium text-espresso">{block.heading}</h4>
          {block.body.map((p) => (
            <p key={p} className="text-sm leading-relaxed text-[var(--text-on-light-muted)]">
              {p}
            </p>
          ))}
        </section>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="fixed inset-0 bg-espresso/80"
        onClick={closeLegalDialog}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-hub-title"
        data-testid="legal-hub-dialog"
        className="relative z-10 flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-sm border border-[var(--border-gold-strong)] bg-ivory text-espresso shadow-warm"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-gold-strong)] bg-wine px-6 py-5 text-ivory">
          <div>
            <p className="text-xs font-sans uppercase tracking-[0.18em] text-gold">
              Pastalicious Atelier · Effective {LEGAL_EFFECTIVE_DATE}
            </p>
            <h3 id="legal-hub-title" className="mt-1 font-serif text-h3 text-ivory">
              Privacy, Terms &amp; Transparency
            </h3>
          </div>
          <button
            type="button"
            onClick={closeLegalDialog}
            aria-label="Close legal and privacy dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[var(--border-gold-subtle)] text-ivory transition-colors hover:bg-cherry cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Keyboard-accessible tab bar */}
        <div
          role="tablist"
          aria-label="Legal and privacy sections"
          className="flex flex-wrap gap-2 border-b border-[var(--border-gold-subtle)] bg-cream/40 px-6 py-3"
        >
          {TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => openLegalTab(tab.id)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    openLegalTab(TABS[(idx + 1) % TABS.length]!.id);
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    openLegalTab(TABS[(idx - 1 + TABS.length) % TABS.length]!.id);
                  }
                }}
                className={[
                  'min-h-[44px] rounded-sm border px-3.5 py-2 text-xs font-sans uppercase tracking-[0.12em] transition-colors cursor-pointer',
                  selected
                    ? 'border-wine bg-wine text-ivory'
                    : 'border-[var(--border-gold-subtle)] bg-ivory text-espresso hover:bg-cream',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'privacy' && renderPolicyBlocks(PRIVACY_POLICY)}
          {activeTab === 'terms' && renderPolicyBlocks(TERMS_OF_SERVICE)}
          {activeTab === 'refund' && renderPolicyBlocks(REFUND_POLICY)}
          {activeTab === 'cookies' && (
            <div className="space-y-6">
              {renderPolicyBlocks(COOKIE_POLICY)}
              <div className="rounded-sm border border-[var(--border-gold-strong)] bg-cream/35 p-4 text-xs text-espresso">
                <p className="font-sans font-medium uppercase tracking-[0.14em] text-[var(--text-gold-on-light)]">
                  Third-Party SDK Audit Verification
                </p>
                <p className="mt-1.5 leading-relaxed text-[var(--text-on-light-muted)]">
                  Verified external runtime analytics SDKs: <strong>0</strong> · External font CDN requests: <strong>0</strong> · Advertising pixels: <strong>0</strong> · Remote image hotlinks: <strong>0</strong>.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'licenses' && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-[var(--text-on-light-muted)]">
                Pastalicious credits the photographers and Creative Commons / Public Domain sources whose real culinary photography is self-hosted locally across Dolci, Drinks, Pasta, Risotto, and Antipasti.
              </p>
              <div className="overflow-x-auto rounded-sm border border-[var(--border-gold-subtle)]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-cream/60 text-espresso uppercase tracking-[0.12em]">
                    <tr>
                      <th className="p-3">Section / Dish</th>
                      <th className="p-3">Creator / Source</th>
                      <th className="p-3">License</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-dark-subtle)]">
                    {IMAGE_LICENSES.map((entry) => (
                      <tr key={`${entry.category}-${entry.title}`}>
                        <td className="p-3 font-medium text-espresso">
                          <span className="block">{entry.title}</span>
                          <span className="text-[11px] text-[var(--text-on-light-muted)]">
                            {entry.sourceFile}
                          </span>
                        </td>
                        <td className="p-3 text-[var(--text-on-light-muted)]">{entry.author}</td>
                        <td className="p-3 font-medium text-[var(--text-accent-on-light)]">
                          {entry.license}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'my-data' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h4 className="font-serif text-xl font-medium text-espresso">
                  On-Device Storage Controls &amp; Right to Erasure
                </h4>
                <p className="text-sm leading-relaxed text-[var(--text-on-light-muted)]">
                  All convenience data lives exclusively inside your browser’s <code>localStorage</code>. Review what is currently saved below and toggle optional storage or permanently wipe all local data anytime.
                </p>
              </div>

              {/* Active Storage Summary */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-sm border border-[var(--border-gold-subtle)] bg-cream/35 p-4">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-gold-on-light)]">
                    Consent Status
                  </p>
                  <p className="mt-1 font-serif text-lg font-medium text-espresso">
                    {status === 'all'
                      ? 'Accepted All'
                      : status === 'essential'
                        ? 'Essential Only'
                        : 'Not Yet Set'}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-on-light-muted)]">
                    Key: <code>{CONSENT_STORAGE_KEY}</code>
                  </p>
                </div>

                <div className="rounded-sm border border-[var(--border-gold-subtle)] bg-cream/35 p-4">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-gold-on-light)]">
                    Pre-Order Wishlist
                  </p>
                  <p className="mt-1 font-serif text-lg font-medium text-espresso tabular-nums">
                    {preorderCount} {preorderCount === 1 ? 'dish' : 'dishes'}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-on-light-muted)]">
                    Key: <code>{PREORDER_STORAGE_KEY}</code>
                  </p>
                </div>

                <div className="rounded-sm border border-[var(--border-gold-subtle)] bg-cream/35 p-4">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-gold-on-light)]">
                    Reservation Draft
                  </p>
                  <p className="mt-1 font-serif text-lg font-medium text-espresso">
                    {resDraft.name || resDraft.email || resDraft.phone ? 'Draft Saved' : 'Empty'}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-on-light-muted)]">
                    Key: <code>{RESERVATION_STORAGE_KEY}</code>
                  </p>
                </div>
              </div>

              {/* Preference Toggle */}
              <div className="flex min-h-[44px] items-start gap-3 rounded-sm border border-[var(--border-gold-strong)] bg-cream/30 p-4">
                <input
                  id="consent-functional-drafts"
                  type="checkbox"
                  checked={functionalDrafts}
                  onChange={(e) => setFunctionalDrafts(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--wine)]"
                />
                <label htmlFor="consent-functional-drafts" className="cursor-pointer text-sm text-espresso">
                  <span className="block font-medium">
                    Save optional reservation draft &amp; table wishlist locally
                  </span>
                  <span className="block text-xs text-[var(--text-on-light-muted)]">
                    Unchecking this immediately removes your saved table wishlist and form draft from this browser.
                  </span>
                </label>
              </div>

              {/* One-click Data Deletion */}
              <div className="flex flex-col gap-3 rounded-sm border border-[var(--text-accent-on-light)] bg-cream/25 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h5 className="font-serif text-lg font-medium text-espresso">
                    Delete All Saved Browser Data
                  </h5>
                  <p className="text-xs text-[var(--text-on-light-muted)]">
                    Permanently erases your wishlist, reservation draft, and consent choice from this device. To delete submitted inquiry records, email{' '}
                    <span className="font-medium text-espresso">{restaurant.email}</span>.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={deleteAllUserData}
                  data-testid="delete-all-user-data-btn"
                  className="shrink-0"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete My Saved Data
                </Button>
              </div>

              {lastDeletedAt && (
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="data-deleted-confirmation"
                  className="flex items-center gap-2 rounded-sm border border-olive bg-olive/10 p-3 text-xs font-medium text-espresso"
                >
                  <CheckCircle2 className="h-4 w-4 text-olive shrink-0" aria-hidden="true" />
                  All saved local pre-order, reservation draft, and consent records have been deleted.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
