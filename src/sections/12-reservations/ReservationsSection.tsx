import { useEffect, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, BellRing, CheckCircle2, Loader2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { SectionShell } from '@/components/layout/SectionShell';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Stepper } from '@/components/ui/Stepper';
import type { Offer, SeatingOption, SeatingOptionId } from '@/data/types';
import { isValidIndianPhone, normaliseIndianPhone } from '@/lib/format';
import { buildSmsReminderPlan } from '@/lib/reminders';
import {
  calcPreorderTotal,
  getActiveOffers,
  getPreorderLines,
  getReservationConfig,
  type PreorderLine,
} from '@/lib/selectors';
import { reservationAdapter, type ReservationResult } from '@/services/reservation';
import { useConsentStore } from '@/state/consent.store';
import { usePreorderStore } from '@/state/preorder.store';
import { useReservationStore } from '@/state/reservation.store';
import { ReservationTicket } from './ReservationTicket';
import { SeatingFloorPlan } from './SeatingFloorPlan';

interface SubmittedTicketSnapshot {
  date: string;
  time: string;
  guests: number;
  seatingOption?: SeatingOption;
  name: string;
  specialRequests?: string;
  selectedOffer?: Offer;
  smsReminderLabels: string[];
  preorderLines: PreorderLine[];
  preorderTotalINR: number;
}

function toLocalISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function ReservationsSection() {
  const config = useMemo(() => getReservationConfig(), []);
  const offers = useMemo(() => getActiveOffers(), []);

  const draft = useReservationStore();
  const openLegalTab = useConsentStore((s) => s.openLegalTab);
  const items = usePreorderStore((s) => s.items);
  const preorderLines = useMemo(() => getPreorderLines(items), [items]);
  const preorderTotalINR = useMemo(() => calcPreorderTotal(items), [items]);

  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [submitResult, setSubmitResult] = useState<ReservationResult | null>(null);
  const [submittedSnapshot, setSubmittedSnapshot] = useState<SubmittedTicketSnapshot | null>(null);
  const [submitErrorMsg, setSubmitErrorMsg] = useState<string | null>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const minDateObj = useMemo(() => new Date(Date.now() + config.minAdvanceHours * 3600_000), [config.minAdvanceHours]);
  const maxDateObj = useMemo(() => new Date(Date.now() + config.maxAdvanceDays * 86400_000), [config.maxAdvanceDays]);
  const minDateISO = toLocalISODate(minDateObj);
  const maxDateISO = toLocalISODate(maxDateObj);

  const formSchema = useMemo(
    () =>
      z
        .object({
          date: z.string().min(1, 'Please choose a reservation date.'),
          time: z.string().min(1, 'Please select a seating time.'),
          guests: z
            .number()
            .int()
            .min(config.partySize.min, `Minimum ${config.partySize.min} guest.`)
            .max(config.partySize.max, `Maximum ${config.partySize.max} guests.`),
          seating: z.enum([
            'intimate-table',
            'window-seating',
            'family-table',
            'chefs-counter',
          ]),
          name: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).'),
          email: z.string().trim().email('Please enter a valid email address.'),
          phone: z
            .string()
            .trim()
            .refine(isValidIndianPhone, 'Enter a valid 10-digit Indian mobile number (+91 optional).'),
          specialRequests: z
            .string()
            .max(500, 'Special requests must be 500 characters or fewer.')
            .optional(),
          remind30Min: z.boolean().optional(),
          remind15Min: z.boolean().optional(),
          acceptPolicies: z
            .boolean()
            .refine((v) => v === true, 'Please review and accept the Privacy Policy & Terms of Service.'),
          confirmAge: z
            .boolean()
            .refine(
              (v) => v === true,
              'Please confirm you are 18+ or submitting with a parent or guardian’s consent.',
            ),
        })
        .superRefine((vals, ctx) => {
          if (config.closedDates.includes(vals.date)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['date'],
              message: 'Pastalicious is closed on the selected date. Please pick another day.',
            });
          }
          const combined = new Date(`${vals.date}T${vals.time}:00`);
          const earliest = new Date(Date.now() + config.minAdvanceHours * 3600_000);
          if (Number.isNaN(combined.getTime()) || combined < earliest) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['time'],
              message: `Please select a date & time at least ${config.minAdvanceHours} hours in advance.`,
            });
          }
          if (vals.date > maxDateISO) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['date'],
              message: `Reservations may be requested up to ${config.maxAdvanceDays} days ahead.`,
            });
          }
          const seatingOpt = config.seatingOptions.find((o) => o.id === vals.seating);
          if (seatingOpt && (vals.guests < seatingOpt.minGuests || vals.guests > seatingOpt.maxGuests)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['seating'],
              message: `${seatingOpt.label} accommodates ${seatingOpt.minGuests}–${seatingOpt.maxGuests} guests. Adjust party size or select another zone.`,
            });
          }
        }),
    [config, maxDateISO],
  );

  type FormValues = z.infer<typeof formSchema>;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur',
    defaultValues: {
      date: draft.date || minDateISO,
      time: draft.time || config.slots[1] || '19:15',
      guests: draft.guests || 2,
      seating: draft.seating || 'intimate-table',
      name: draft.name,
      email: draft.email,
      phone: draft.phone,
      specialRequests: draft.specialRequests,
      remind30Min: Boolean(draft.remind30Min),
      remind15Min: Boolean(draft.remind15Min),
      acceptPolicies: false,
      confirmAge: false,
    },
  });

  const watched = watch();

  // Sync external store updates (e.g. from Atmosphere "Reserve this mood" or Offers "Request this experience")
  useEffect(() => {
    setValue('seating', draft.seating, { shouldValidate: true });
  }, [draft.seating, setValue]);

  // Persist form changes into reservation draft store
  useEffect(() => {
    const subscription = watch((vals) => {
      draft.updateDraft({
        date: vals.date ?? draft.date,
        time: vals.time ?? draft.time,
        guests: typeof vals.guests === 'number' ? vals.guests : draft.guests,
        seating: (vals.seating as SeatingOptionId) ?? draft.seating,
        name: vals.name ?? '',
        email: vals.email ?? '',
        phone: vals.phone ?? '',
        specialRequests: vals.specialRequests ?? '',
        remind30Min: Boolean(vals.remind30Min),
        remind15Min: Boolean(vals.remind15Min),
      });
    });
    return () => subscription.unsubscribe();
  }, [draft, watch]);

  const selectedOffer = offers.find((o) => o.id === draft.selectedOfferId);
  const selectedSeatingObj = config.seatingOptions.find((s) => s.id === watched.seating);
  const previewAllReminders = useMemo(
    () =>
      buildSmsReminderPlan({
        date: watched.date,
        time: watched.time,
        guests: watched.guests,
        seatingLabel: selectedSeatingObj?.label ?? watched.seating,
        prefs: { thirtyMinutesBefore: true, fifteenMinutesBefore: true },
      }),
    [watched.date, watched.time, watched.guests, watched.seating, selectedSeatingObj?.label],
  );
  const reminder30Preview = previewAllReminders.find((r) => r.offsetMinutes === 30);
  const reminder15Preview = previewAllReminders.find((r) => r.offsetMinutes === 15);
  const activeSmsReminderLabels = useMemo(() => {
    const labels: string[] = [];
    if (watched.remind30Min && reminder30Preview) {
      labels.push(`30 min prior (${reminder30Preview.scheduledForIST})`);
    }
    if (watched.remind15Min && reminder15Preview) {
      labels.push(`15 min prior (${reminder15Preview.scheduledForIST})`);
    }
    return labels;
  }, [watched.remind30Min, watched.remind15Min, reminder30Preview, reminder15Preview]);
  const errorEntries = Object.entries(errors);

  const onValidSubmit = async (vals: FormValues) => {
    setSubmitState('submitting');
    setSubmitErrorMsg(null);
    const normalisedPhone = normaliseIndianPhone(vals.phone) ?? vals.phone;

    try {
      const result = await reservationAdapter.submit({
        date: vals.date,
        time: vals.time,
        guests: vals.guests,
        seating: vals.seating,
        name: vals.name.trim(),
        email: vals.email.trim(),
        phone: normalisedPhone,
        specialRequests: vals.specialRequests?.trim() || undefined,
        selectedOfferId: draft.selectedOfferId,
        preorderItems: preorderLines.map((l) => ({
          dishId: l.dish.id,
          name: l.dish.name,
          quantity: l.quantity,
          priceINR: l.dish.priceINR,
        })),
        preorderTotalINR,
        smsReminders: {
          thirtyMinutesBefore: Boolean(vals.remind30Min),
          fifteenMinutesBefore: Boolean(vals.remind15Min),
        },
      });

      if (result.status === 'failed') {
        setSubmitState('error');
        setSubmitErrorMsg(result.message);
        return;
      }

      const submittedSeatingObj = config.seatingOptions.find((s) => s.id === vals.seating);
      setSubmittedSnapshot({
        date: vals.date,
        time: vals.time,
        guests: vals.guests,
        seatingOption: submittedSeatingObj,
        name: vals.name.trim(),
        specialRequests: vals.specialRequests?.trim() || undefined,
        selectedOffer,
        smsReminderLabels: (result.scheduledSmsReminders ?? []).map(
          (r) => `${r.offsetMinutes} min prior (${r.scheduledForIST})`,
        ),
        preorderLines: [...preorderLines],
        preorderTotalINR,
      });
      setSubmitResult(result);
      setSubmitState('success');
      requestAnimationFrame(() => {
        document.getElementById('reservations')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      draft.resetDraft();
      reset({
        date: minDateISO,
        time: config.slots[1] || '19:15',
        guests: 2,
        seating: 'intimate-table',
        name: '',
        email: '',
        phone: '',
        specialRequests: '',
        remind30Min: false,
        remind15Min: false,
        acceptPolicies: false,
        confirmAge: false,
      });
    } catch {
      setSubmitState('error');
      setSubmitErrorMsg('Unable to submit your request right now. Please try again.');
    }
  };

  const onInvalidSubmit = () => {
    const firstKey = Object.keys(errors)[0] as keyof FormValues | undefined;
    if (firstKey) {
      setFocus(firstKey);
    }
    errorSummaryRef.current?.focus();
  };

  const inputClass =
    'min-h-[44px] w-full rounded-sm border border-[var(--border-gold-strong)] bg-ivory px-3.5 py-2 text-sm text-espresso placeholder:text-[var(--text-on-light-muted)]/60';

  return (
    <SectionShell id="reservations" tone="ivory" ariaLabelledBy="reservations-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-[var(--border-gold-subtle)] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-script-accent text-[var(--text-gold-on-light)]">
              Prenotazione
            </p>
            <h2 id="reservations-heading" className="mt-1 font-serif text-h2 text-espresso">
              Request a Table
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[var(--text-on-light-muted)]">
            {config.requestNotice}
          </p>
        </div>

        {submitState === 'success' && submitResult ? (
          <div className="mt-10 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
            <div
              role="status"
              aria-live="polite"
              className="rounded-sm border border-[var(--border-gold-strong)] bg-cream/40 p-8 text-center shadow-warm"
            >
              <CheckCircle2 className="mx-auto h-12 w-12 text-olive" aria-hidden="true" />
              <p className="mt-3 font-script-accent text-[var(--text-gold-on-light)]">
                Grazie
              </p>
              <h3 className="mt-1 font-serif text-h3 text-espresso">Request Received</h3>
              <p className="mt-3 text-base text-espresso">{submitResult.message}</p>
              {submitResult.reference && (
                <p className="mt-4 inline-block rounded-sm border border-[var(--border-gold-strong)] bg-ivory px-4 py-2 font-mono text-sm font-medium text-espresso">
                  Reference: {submitResult.reference}
                </p>
              )}

              {submitResult.scheduledSmsReminders &&
                submitResult.scheduledSmsReminders.length > 0 && (
                  <div
                    data-testid="scheduled-sms-summary"
                    className="mt-6 rounded-sm border border-[var(--border-gold-subtle)] bg-ivory/85 p-4 text-left"
                  >
                    <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--text-gold-on-light)]">
                      <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                      Scheduled SMS Arrival Reminders
                    </p>
                    <ul className="mt-2.5 space-y-2 text-xs text-espresso">
                      {submitResult.scheduledSmsReminders.map((rem) => (
                        <li
                          key={rem.offsetMinutes}
                          className="rounded-sm border border-[var(--border-gold-subtle)] bg-cream/30 px-3 py-2"
                        >
                          <div className="flex items-center justify-between gap-2 font-medium">
                            <span>{rem.offsetMinutes} minutes before dining</span>
                            <span className="font-mono text-[11px] text-[var(--text-gold-on-light)]">
                              {rem.scheduledForIST}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--text-on-light-muted)]">
                            {rem.message}
                          </p>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[11px] text-[var(--text-on-light-muted)]">
                      {submitResult.scheduledSmsReminders.some(
                        (r) => r.status === 'scheduled_twilio_sms',
                      )
                        ? 'Queued for carrier SMS dispatch ahead of your seating.'
                        : 'Saved in your request schedule (carrier SMS dispatch activates when Twilio keys are configured).'}
                    </p>
                  </div>
                )}

              <div className="mt-8">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSubmitState('idle');
                    setSubmitResult(null);
                    setSubmittedSnapshot(null);
                  }}
                >
                  Submit another request
                </Button>
              </div>
            </div>

            {submittedSnapshot && (
              <ReservationTicket
                date={submittedSnapshot.date}
                time={submittedSnapshot.time}
                guests={submittedSnapshot.guests}
                seatingOption={submittedSnapshot.seatingOption}
                name={submittedSnapshot.name}
                specialRequests={submittedSnapshot.specialRequests}
                selectedOffer={submittedSnapshot.selectedOffer}
                smsReminderLabels={submittedSnapshot.smsReminderLabels}
                preorderLines={submittedSnapshot.preorderLines}
                preorderTotalINR={submittedSnapshot.preorderTotalINR}
                referenceCode={submitResult.reference}
              />
            )}
          </div>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            <form
              noValidate
              onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)}
              className="space-y-6 rounded-sm border border-[var(--border-gold-subtle)] bg-cream/30 p-6 shadow-warm sm:p-8"
            >
              {/* Accessible Error Summary on Submit */}
              {errorEntries.length > 0 && (
                <div
                  ref={errorSummaryRef}
                  tabIndex={-1}
                  role="alert"
                  className="rounded-sm border border-tomato bg-tomato/10 p-4 text-sm text-espresso"
                >
                  <div className="flex items-center gap-2 font-medium text-tomato">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Please check the following details before submitting:</span>
                  </div>
                  <ul className="mt-2 list-disc pl-5 text-xs space-y-1">
                    {errorEntries.map(([field, err]) => (
                      <li key={field}>{err?.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              {submitState === 'error' && submitErrorMsg && (
                <div role="alert" className="rounded-sm border border-tomato bg-tomato/10 p-4 text-sm text-tomato">
                  {submitErrorMsg}
                </div>
              )}

              {selectedOffer && (
                <div className="flex items-center justify-between gap-3 rounded-sm border border-[var(--border-gold-strong)] bg-ivory px-4 py-3 text-sm">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-gold-on-light)]">
                      Requested Experience
                    </p>
                    <p className="font-serif text-lg font-medium text-espresso">
                      {selectedOffer.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => draft.selectOffer(null)}
                    aria-label="Remove selected experience offer"
                    className="flex h-9 w-9 items-center justify-center rounded-sm text-espresso hover:bg-cream cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Date, Time & Party Size */}
              <div className="grid gap-5 sm:grid-cols-3">
                <Field id="res-date" label="Date" required error={errors.date?.message}>
                  <input
                    id="res-date"
                    type="date"
                    min={minDateISO}
                    max={maxDateISO}
                    aria-invalid={Boolean(errors.date)}
                    aria-describedby={errors.date ? 'res-date-error' : undefined}
                    className={inputClass}
                    disabled={submitState === 'submitting'}
                    {...register('date')}
                  />
                </Field>

                <Field id="res-time" label="Seating Time" required error={errors.time?.message}>
                  <select
                    id="res-time"
                    aria-invalid={Boolean(errors.time)}
                    aria-describedby={errors.time ? 'res-time-error' : undefined}
                    className={inputClass}
                    disabled={submitState === 'submitting'}
                    {...register('time')}
                  >
                    {config.slots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field id="res-guests" label="Guests" required error={errors.guests?.message}>
                  <Stepper
                    value={watched.guests}
                    min={config.partySize.min}
                    max={config.partySize.max}
                    onIncrement={() =>
                      setValue(
                        'guests',
                        Math.min(config.partySize.max, (watched.guests || 2) + 1),
                        { shouldValidate: true },
                      )
                    }
                    onDecrement={() =>
                      setValue(
                        'guests',
                        Math.max(config.partySize.min, (watched.guests || 2) - 1),
                        { shouldValidate: true },
                      )
                    }
                    label="Number of guests"
                    surface="light"
                  />
                </Field>
              </div>

              {/* Interactive SVG Floor Plan Seating Zone Selector */}
              <div>
                <SeatingFloorPlan
                  options={config.seatingOptions}
                  selected={watched.seating}
                  guests={watched.guests}
                  onSelect={(id) => {
                    setValue('seating', id, { shouldValidate: true });
                    draft.selectSeating(id);
                  }}
                />
                {errors.seating?.message && (
                  <p role="alert" className="mt-2 text-xs font-medium text-tomato">
                    {errors.seating.message}
                  </p>
                )}
              </div>

              {/* Guest Contact Details (Minimal data required to confirm booking) */}
              <div className="space-y-4">
                <p className="text-xs text-[var(--text-on-light-muted)]">
                  Data minimisation: we collect only your name, phone, and email to respond to your seating request.
                </p>
                <div className="grid gap-5 sm:grid-cols-2">
                <Field id="res-name" label="Full Name" required error={errors.name?.message}>
                  <input
                    id="res-name"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g. Ananya Rao"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'res-name-error' : undefined}
                    className={inputClass}
                    disabled={submitState === 'submitting'}
                    {...register('name')}
                  />
                </Field>

                <Field
                  id="res-phone"
                  label="Mobile Number"
                  required
                  hint="India mobile (+91 or 10 digits)"
                  error={errors.phone?.message}
                >
                  <input
                    id="res-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'res-phone-error' : 'res-phone-hint'}
                    className={inputClass}
                    disabled={submitState === 'submitting'}
                    {...register('phone')}
                  />
                </Field>
              </div>
              </div>

              <Field id="res-email" label="Email Address" required error={errors.email?.message}>
                <input
                  id="res-email"
                  type="email"
                  autoComplete="email"
                  placeholder="guest@example.com"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'res-email-error' : undefined}
                  className={inputClass}
                  disabled={submitState === 'submitting'}
                  {...register('email')}
                />
              </Field>

              <Field
                id="res-notes"
                label="Special Requests (Optional)"
                hint={`${(watched.specialRequests ?? '').length} / 500 characters`}
                error={errors.specialRequests?.message}
              >
                <textarea
                  id="res-notes"
                  rows={3}
                  maxLength={500}
                  placeholder="Dietary preferences, milestone celebration, quiet corner request..."
                  aria-invalid={Boolean(errors.specialRequests)}
                  aria-describedby={errors.specialRequests ? 'res-notes-error' : 'res-notes-hint'}
                  className="w-full rounded-sm border border-[var(--border-gold-strong)] bg-ivory px-3.5 py-2.5 text-sm text-espresso placeholder:text-[var(--text-on-light-muted)]/60"
                  disabled={submitState === 'submitting'}
                  {...register('specialRequests')}
                />
              </Field>

              {/* Optional SMS Arrival Reminders (30m & 15m prior) */}
              <fieldset className="space-y-3 rounded-sm border border-[var(--border-gold-subtle)] bg-ivory/80 p-4">
                <legend className="flex items-center gap-1.5 px-1 text-[11px] font-sans uppercase tracking-[0.14em] text-[var(--text-gold-on-light)]">
                  <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                  SMS Table Reminders (Optional)
                </legend>
                <p className="text-xs leading-relaxed text-[var(--text-on-light-muted)]">
                  Receive a gentle SMS reminder on your mobile number prior to your seating time so you never miss your table:
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label
                    htmlFor="res-remind-30"
                    className="flex cursor-pointer items-start gap-3 rounded-sm border border-[var(--border-gold-subtle)] bg-cream/35 px-3.5 py-2.5 text-xs text-espresso hover:border-[var(--border-gold-strong)]"
                  >
                    <input
                      id="res-remind-30"
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--wine)]"
                      disabled={submitState === 'submitting'}
                      {...register('remind30Min')}
                    />
                    <span>
                      <span className="block font-medium">30 minutes prior</span>
                      <span className="block text-[11px] text-[var(--text-on-light-muted)]">
                        {reminder30Preview
                          ? `Scheduled for ${reminder30Preview.scheduledForIST}`
                          : 'Before seating'}
                      </span>
                    </span>
                  </label>

                  <label
                    htmlFor="res-remind-15"
                    className="flex cursor-pointer items-start gap-3 rounded-sm border border-[var(--border-gold-subtle)] bg-cream/35 px-3.5 py-2.5 text-xs text-espresso hover:border-[var(--border-gold-strong)]"
                  >
                    <input
                      id="res-remind-15"
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--wine)]"
                      disabled={submitState === 'submitting'}
                      {...register('remind15Min')}
                    />
                    <span>
                      <span className="block font-medium">15 minutes prior</span>
                      <span className="block text-[11px] text-[var(--text-on-light-muted)]">
                        {reminder15Preview
                          ? `Scheduled for ${reminder15Preview.scheduledForIST}`
                          : 'Before seating'}
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>

              {/* Explicit Unchecked Form Consents + Age / Guardian Confirmation */}
              <fieldset className="space-y-3 rounded-sm border border-[var(--border-gold-subtle)] bg-ivory/80 p-4">
                <legend className="px-1 text-[11px] font-sans uppercase tracking-[0.14em] text-[var(--text-gold-on-light)]">
                  Required Consents &amp; Age Eligibility
                </legend>

                <div>
                  <div className="flex items-start gap-3">
                    <input
                      id="res-accept-policies"
                      type="checkbox"
                      aria-invalid={Boolean(errors.acceptPolicies)}
                      aria-describedby={
                        errors.acceptPolicies ? 'res-accept-policies-error' : undefined
                      }
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--wine)]"
                      disabled={submitState === 'submitting'}
                      {...register('acceptPolicies')}
                    />
                    <div className="text-xs leading-relaxed text-espresso">
                      <label htmlFor="res-accept-policies" className="cursor-pointer">
                        I consent to Pastalicious using these details solely to handle my table request under the{' '}
                      </label>
                      <button
                        type="button"
                        onClick={() => openLegalTab('privacy')}
                        className="font-medium text-[var(--text-accent-on-light)] underline underline-offset-2 cursor-pointer"
                      >
                        Privacy Policy
                      </button>
                      ,{' '}
                      <button
                        type="button"
                        onClick={() => openLegalTab('terms')}
                        className="font-medium text-[var(--text-accent-on-light)] underline underline-offset-2 cursor-pointer"
                      >
                        Terms of Service
                      </button>
                      {' & '}
                      <button
                        type="button"
                        onClick={() => openLegalTab('refund')}
                        className="font-medium text-[var(--text-accent-on-light)] underline underline-offset-2 cursor-pointer"
                      >
                        Refund Policy
                      </button>
                      .
                    </div>
                  </div>
                  {errors.acceptPolicies?.message && (
                    <p
                      id="res-accept-policies-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-[var(--text-accent-on-light)]"
                    >
                      {errors.acceptPolicies.message}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-start gap-3">
                    <input
                      id="res-confirm-age"
                      type="checkbox"
                      aria-invalid={Boolean(errors.confirmAge)}
                      aria-describedby={errors.confirmAge ? 'res-confirm-age-error' : undefined}
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--wine)]"
                      disabled={submitState === 'submitting'}
                      {...register('confirmAge')}
                    />
                    <label htmlFor="res-confirm-age" className="cursor-pointer text-xs leading-relaxed text-espresso">
                      I confirm that I am 18 years of age or older, or submitting with a parent or guardian’s consent (required for minor guests).
                    </label>
                  </div>
                  {errors.confirmAge?.message && (
                    <p
                      id="res-confirm-age-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-[var(--text-accent-on-light)]"
                    >
                      {errors.confirmAge.message}
                    </p>
                  )}
                </div>
              </fieldset>

              <Button
                type="submit"
                size="lg"
                variant="primary"
                disabled={submitState === 'submitting'}
                className="w-full"
              >
                {submitState === 'submitting' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Sending reservation request...
                  </>
                ) : (
                  'Send reservation request'
                )}
              </Button>
            </form>

            {/* Live Perforated Reservation Ticket */}
            <div className="lg:sticky lg:top-24">
              <ReservationTicket
                date={watched.date}
                time={watched.time}
                guests={watched.guests}
                seatingOption={selectedSeatingObj}
                name={watched.name}
                specialRequests={watched.specialRequests}
                selectedOffer={selectedOffer}
                smsReminderLabels={activeSmsReminderLabels}
                preorderLines={preorderLines}
                preorderTotalINR={preorderTotalINR}
              />
            </div>
          </div>
        )}
      </div>
    </SectionShell>
  );
}
