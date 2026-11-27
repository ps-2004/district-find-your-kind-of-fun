import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { ExperienceImage } from '../components/ExperienceImage';
import { PriceBreakdown } from '../components/PriceBreakdown';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import {
  calculatePriceBreakdown,
  evaluateCancellationEligibility,
  formatINR,
} from '../utils/filtering';

interface CheckoutProps {
  experienceId: string;
}

const STEPS = [
  { number: 1, label: 'Booking details' },
  { number: 2, label: 'Guest & summary' },
  { number: 3, label: 'Confirm' },
];

export const Checkout: React.FC<CheckoutProps> = ({ experienceId }) => {
  const { getExperienceById, profile, createBooking, upsertCartItem, showToast } = useApp();
  const { navigate } = useRouter();
  const confirmedRef = useRef(false);

  const experience = getExperienceById(experienceId);

  const initialParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const parsedQty = Number(params.get('qty'));
    const qty = !Number.isNaN(parsedQty) && parsedQty >= 1 && parsedQty <= 10 ? parsedQty : 2;
    const date = params.get('date') || '';
    const time = params.get('time') || '';
    return { qty, date, time };
  }, []);

  const availableDates = useMemo(() => {
    if (!experience) return [];
    return experience.availableDates && experience.availableDates.length > 0
      ? experience.availableDates
      : [experience.date];
  }, [experience]);

  const availableTimes = useMemo(() => {
    if (!experience) return [];
    return experience.availableTimes && experience.availableTimes.length > 0
      ? experience.availableTimes
      : [experience.time];
  }, [experience]);

  const [step, setStep] = useState<number>(1);
  const [ticketCount, setTicketCount] = useState<number>(initialParams.qty);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    availableDates.includes(initialParams.date)
      ? initialParams.date
      : availableDates[0] ?? experience?.date ?? ''
  );
  const [selectedTime, setSelectedTime] = useState<string>(() =>
    availableTimes.includes(initialParams.time)
      ? initialParams.time
      : availableTimes[0] ?? experience?.time ?? ''
  );
  const [attendeeName, setAttendeeName] = useState<string>(profile.name);
  const [attendeeEmail, setAttendeeEmail] = useState<string>(profile.email);
  const [attendeePhone, setAttendeePhone] = useState<string>(profile.phone);
  const [formError, setFormError] = useState<string>('');

  useEffect(() => {
    if (!attendeeName && profile.name) setAttendeeName(profile.name);
    if (!attendeeEmail && profile.email) setAttendeeEmail(profile.email);
    if (!attendeePhone && profile.phone) setAttendeePhone(profile.phone);
  }, [profile.name, profile.email, profile.phone]);

  // Automatically save in-progress booking into Cart so leaving mid-way preserves progress
  useEffect(() => {
    if (
      !experience ||
      experience.status === 'Sold Out' ||
      experience.status === 'Paused' ||
      confirmedRef.current
    ) {
      return;
    }
    upsertCartItem(
      {
        experienceId: experience.id,
        date: selectedDate || experience.date,
        isoDate: experience.isoDate,
        time: selectedTime || experience.time,
        ticketCount,
        stepReached: step,
      },
      { silent: true }
    );
  }, [experience?.id, selectedDate, selectedTime, ticketCount, step, upsertCartItem]);

  if (!experience || experience.status === 'Sold Out' || experience.status === 'Paused') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[var(--text-ink)]">
          {experience?.status === 'Sold Out'
            ? 'This experience is currently sold out'
            : 'Experience unavailable for booking'}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Browse similar upcoming experiences in your city.
        </p>
        <button
          type="button"
          onClick={() => navigate('/explore')}
          className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--text-ink)] text-[var(--bg-canvas)] text-sm font-semibold cursor-pointer"
        >
          Return to Explore
        </button>
      </div>
    );
  }

  const breakdown = calculatePriceBreakdown(experience.price, ticketCount);
  const cancellation = evaluateCancellationEligibility({
    date: selectedDate || experience.date,
    time: selectedTime || experience.time,
    isoDate: experience.isoDate,
    cancellationPolicy: experience.cancellationPolicy,
  });

  const handleNextFromGuestDetails = () => {
    const trimmedName = attendeeName.trim();
    const trimmedEmail = attendeeEmail.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setFormError('Please enter the primary attendee’s full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address for your booking confirmation.');
      return;
    }
    setFormError('');
    setStep(3);
  };

  const handleConfirmBooking = () => {
    confirmedRef.current = true;
    const booking = createBooking({
      experienceId: experience.id,
      experienceTitle: experience.title,
      experienceImage: experience.image,
      category: experience.category,
      city: experience.city,
      venueName: experience.venueName,
      location: experience.location,
      date: selectedDate || experience.date,
      isoDate: experience.isoDate,
      time: selectedTime || experience.time,
      ticketCount,
      pricePerTicket: experience.price,
      convenienceFee: breakdown.convenienceFee,
      gstAmount: breakdown.gstAmount,
      totalAmount: breakdown.total,
      attendeeName: attendeeName.trim(),
      attendeeEmail: attendeeEmail.trim(),
      attendeePhone: attendeePhone.trim() || '+91 98100 00214',
    });
    showToast(`Booking ${booking.id} confirmed`);
    navigate(`/confirmation/${booking.id}`, { replace: true });
  };

  const handleLeaveCheckout = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      showToast('Booking saved to your Cart — resume anytime', 'View Cart', () =>
        navigate('/cart')
      );
      navigate(`/experience/${experience.id}`);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24">
      {/* Back + Header */}
      <button
        type="button"
        onClick={handleLeaveCheckout}
        className="inline-flex items-center gap-2 min-h-[42px] px-3 -ml-3 rounded-lg text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{step > 1 ? `Back to Step ${step - 1}` : 'Back to experience'}</span>
      </button>

      <div className="mt-3 mb-7">
        <p className="text-xs font-medium text-[var(--text-muted)]">
          Transparent pricing <span aria-hidden="true">·</span> Instant mobile ticket
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)]">
          Complete your booking
        </h1>
      </div>

      {/* 3-Step Progress Bar */}
      <nav aria-label="Checkout progress" className="mb-8">
        <ol className="grid grid-cols-3 gap-3 sm:gap-5">
          {STEPS.map((s) => {
            const completed = step > s.number;
            const current = step === s.number;
            return (
              <li key={s.number} className="space-y-1.5">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    completed || current ? 'bg-[var(--accent)]' : 'bg-[var(--border-hairline)]'
                  }`}
                />
                <div className="flex items-center gap-1.5 text-xs">
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      current || completed ? 'text-[var(--text-ink)]' : 'text-[var(--text-faint)]'
                    }`}
                  >
                    0{s.number}.
                  </span>
                  <span
                    className={`truncate ${
                      current ? 'font-semibold text-[var(--text-ink)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main Split: Active Step Form + Persistent Order Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Step Card */}
        <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-7 space-y-6">
          {/* STEP 1: Booking Details */}
          {step === 1 && (
            <>
              <div>
                <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
                  Step 1: Choose schedule & tickets
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  All fees and taxes are shown upfront with no hidden charges.
                </p>
              </div>

              {/* Date & Time Slot Editors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="checkout-date"
                    className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
                  >
                    Date
                  </label>
                  <select
                    id="checkout-date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] cursor-pointer"
                  >
                    {availableDates.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="checkout-time"
                    className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
                  >
                    Time slot
                  </label>
                  <select
                    id="checkout-time"
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] cursor-pointer"
                  >
                    {availableTimes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Ticket Selector */}
              <div className="p-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-ink)]">Standard Entry Pass</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {formatINR(experience.price)} per person · Includes all listed inclusions
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 border border-[var(--border-hairline)] rounded-xl p-1 bg-[var(--bg-surface)] shrink-0">
                  <button
                    type="button"
                    onClick={() => setTicketCount((c) => Math.max(1, c - 1))}
                    disabled={ticketCount <= 1}
                    aria-label="Decrease tickets"
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-7 text-center font-mono text-sm font-semibold text-[var(--text-ink)] tabular-nums">
                    {ticketCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTicketCount((c) => Math.min(10, c + 1))}
                    disabled={ticketCount >= 10}
                    aria-label="Increase tickets"
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-start gap-2.5 text-xs">
                {cancellation.possible ? (
                  <ShieldCheck className="w-4 h-4 text-[var(--positive)] shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p
                    className={`font-semibold ${
                      cancellation.possible ? 'text-[var(--positive)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {cancellation.statusLabel}
                  </p>
                  <p className="text-[var(--text-muted)] leading-relaxed">
                    {cancellation.detailMessage}
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Continue to guest details</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {/* STEP 2: Attendee & Booking Summary */}
          {step === 2 && (
            <>
              <div>
                <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
                  Step 2: Guest details & summary
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Your mobile ticket and booking confirmation will be linked to these details.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-email"
                    className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
                  >
                    Phone number (optional)
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={attendeePhone}
                    onChange={(e) => setAttendeePhone(e.target.value)}
                    placeholder="+91 98100 00214"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)]"
                  />
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[var(--danger)]">
                    {formError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[48px] px-4 py-3 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer"
                >
                  Edit schedule
                </button>
                <button
                  type="button"
                  onClick={handleNextFromGuestDetails}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
                >
                  <span>Review booking details</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {/* STEP 3: Review & Confirm Booking */}
          {step === 3 && (
            <>
              <div>
                <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
                  Step 3: Review & confirm booking
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Verify your tickets, schedule, and guest details before confirming.
                </p>
              </div>

              <dl className="divide-y divide-[var(--border-subtle)] text-sm border-y border-[var(--border-subtle)]">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">Experience</dt>
                  <dd className="font-semibold text-[var(--text-ink)] text-right">
                    {experience.title}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">Venue</dt>
                  <dd className="font-medium text-[var(--text-ink)] text-right">
                    {experience.venueName}, {experience.location}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">Date & time</dt>
                  <dd className="font-medium text-[var(--text-ink)] text-right">
                    {selectedDate} · {selectedTime}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">Attendee</dt>
                  <dd className="font-medium text-[var(--text-ink)] text-right">
                    {attendeeName} ({attendeeEmail})
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">Cancellation</dt>
                  <dd
                    className={`font-semibold text-right ${
                      cancellation.possible ? 'text-[var(--positive)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {cancellation.statusLabel}
                  </dd>
                </div>
              </dl>

              <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-3">
                <p className="text-xs font-semibold text-[var(--text-muted)]">Price breakdown</p>
                <PriceBreakdown pricePerTicket={experience.price} ticketCount={ticketCount} />
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-[48px] px-4 py-3 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer"
                  >
                    Edit details
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmBooking}
                    className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Confirm booking · {formatINR(breakdown.total)}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right: Persistent Experience & Price Summary */}
        <aside className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <div className="flex gap-3.5">
            <div className="w-24 h-20 rounded-xl overflow-hidden bg-[var(--bg-subtle)] shrink-0">
              <ExperienceImage
                src={experience.image}
                alt={experience.title}
                category={experience.category}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--text-muted)]">
                {experience.category} · {experience.city}
              </p>
              <h3 className="mt-0.5 font-display text-base font-bold text-[var(--text-ink)] leading-snug">
                {experience.title}
              </h3>
            </div>
          </div>

          <div className="space-y-2 text-xs text-[var(--text-muted)] py-3.5 border-y border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-[var(--text-ink)]" />
              <span>{selectedDate}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[var(--text-ink)]" />
              <span>
                {selectedTime} · {experience.duration}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[var(--text-ink)]" />
              <span>
                {experience.venueName}, {experience.location}
              </span>
            </div>
          </div>

          <PriceBreakdown pricePerTicket={experience.price} ticketCount={ticketCount} />
        </aside>
      </div>
    </div>
  );
};
