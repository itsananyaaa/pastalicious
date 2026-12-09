import { Download } from 'lucide-react';
import { Pill } from '@/components/ui/Pill';
import type { Offer, SeatingOption } from '@/data/types';
import { formatINR } from '@/lib/format';
import type { PreorderLine } from '@/lib/selectors';

interface ReservationTicketProps {
  date: string;
  time: string;
  guests: number;
  seatingOption?: SeatingOption;
  name: string;
  specialRequests?: string;
  selectedOffer?: Offer;
  preorderLines: PreorderLine[];
  preorderTotalINR: number;
  referenceCode?: string;
}

export function ReservationTicket({
  date,
  time,
  guests,
  seatingOption,
  name,
  specialRequests,
  selectedOffer,
  preorderLines,
  preorderTotalINR,
  referenceCode,
}: ReservationTicketProps) {
  const handleDownloadTicket = () => {
    const lines = [
      'PASTALICIOUS — RESERVATION REQUEST TICKET',
      referenceCode ? `Reference: ${referenceCode}` : 'Status: Draft Request (Not yet submitted)',
      `Guest: ${name || 'Guest'}`,
      `Date: ${date || '—'}`,
      `Time: ${time || '—'}`,
      `Party Size: ${guests} guests`,
      `Seating Preference: ${seatingOption?.label ?? '—'}`,
      selectedOffer ? `Experience Request: ${selectedOffer.title}` : '',
      specialRequests ? `Special Requests: ${specialRequests}` : '',
      '',
      preorderLines.length > 0
        ? `Pre-order Wishlist (${formatINR(preorderTotalINR)}):\n` +
          preorderLines.map((l) => `  - ${l.quantity}x ${l.dish.name} (${formatINR(l.lineTotalINR)})`).join('\n')
        : 'No pre-order dishes attached.',
      '',
      'Note: This is a reservation request only. No payment has been charged.',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pastalicious-request-${referenceCode ?? 'draft'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside
      aria-label="Live reservation request ticket"
      data-testid="reservation-ticket"
      className="relative overflow-hidden rounded-sm border border-[var(--border-gold-strong)] bg-cream/40 text-espresso shadow-warm"
    >
      {/* Ticket Header */}
      <div className="border-b border-dashed border-[var(--border-gold-strong)] bg-wine px-6 py-5 text-ivory">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-script-accent text-gold">Pastalicious</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-cream/90">
              Reservation Request
            </p>
          </div>
          <Pill tone="accent">{referenceCode ?? 'Draft Ticket'}</Pill>
        </div>
      </div>

      {/* Perforated edge notches */}
      <div className="relative px-6 py-6 space-y-5">
        <div className="grid grid-cols-2 gap-4 border-b border-[var(--border-gold-subtle)] pb-4 text-sm">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
              Date
            </p>
            <p className="mt-0.5 font-serif text-lg font-medium">{date || '—'}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
              Time
            </p>
            <p className="mt-0.5 font-serif text-lg font-medium">{time || '—'}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
              Party Size
            </p>
            <p className="mt-0.5 font-serif text-lg font-medium tabular-nums">
              {guests} {guests === 1 ? 'Guest' : 'Guests'}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
              Seating Zone
            </p>
            <p className="mt-0.5 font-serif text-lg font-medium">
              {seatingOption?.label ?? '—'}
            </p>
          </div>
        </div>

        <div className="space-y-2 border-b border-[var(--border-gold-subtle)] pb-4 text-sm">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
              Guest Name
            </p>
            <p className="mt-0.5 font-medium">{name.trim() || 'To be entered'}</p>
          </div>
          {selectedOffer && (
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
                Selected Experience
              </p>
              <p className="mt-0.5 font-medium text-[var(--text-accent-on-light)]">{selectedOffer.title}</p>
            </div>
          )}
          {specialRequests?.trim() && (
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
                Special Requests
              </p>
              <p className="mt-0.5 italic text-[var(--text-on-light-muted)]">
                {specialRequests}
              </p>
            </div>
          )}
        </div>

        {/* Attached Pre-order Wishlist */}
        <div>
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
              Pre-order Wishlist
            </p>
            <span className="font-serif text-lg font-medium tabular-nums">
              {formatINR(preorderTotalINR)}
            </span>
          </div>

          {preorderLines.length === 0 ? (
            <p className="mt-2 text-xs italic text-[var(--text-on-light-muted)]">
              No dishes selected — you may still submit a table request or{' '}
              <a href="#build-table" className="font-medium text-[var(--text-accent-on-light)] underline">
                compose your table
              </a>
              .
            </p>
          ) : (
            <ul className="mt-2.5 space-y-1.5 text-xs">
              {preorderLines.map(({ dish, quantity, lineTotalINR }) => (
                <li key={dish.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    {quantity} × {dish.name}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatINR(lineTotalINR)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-3 border-t border-dashed border-[var(--border-gold-strong)] pt-4">
          <div className="rounded-sm border border-[var(--border-gold-subtle)] bg-ivory/70 px-3 py-2 text-[11px] text-espresso">
            <div className="flex justify-between">
              <span className="text-[var(--text-on-light-muted)]">Online Booking / Platform Fee</span>
              <span className="font-medium tabular-nums">₹0 (No hidden fees)</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-[var(--text-on-light-muted)]">Due Online Now</span>
              <span className="font-medium tabular-nums">₹0</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="max-w-[220px] text-[11px] leading-snug text-[var(--text-on-light-muted)]">
              Request only · Applicable GST settled in dining room
            </p>
            <button
              type="button"
              onClick={handleDownloadTicket}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-[var(--border-gold-strong)] px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-espresso hover:bg-cream cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Save Ticket
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
