import React from 'react';
import { CalendarPlus, CheckCircle2, Home as HomeIcon, Ticket } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { downloadCalendarEvent, formatINR } from '../utils/filtering';

interface BookingConfirmationProps {
  bookingId: string;
}

/** Deterministic local QR-style pass visual */
const TicketQrVisual: React.FC<{ seed: string }> = ({ seed }) => {
  const size = 11;
  const cells: boolean[] = [];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 9973;
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= size - 3;
      const inBottomLeft = r >= size - 3 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const isBorder =
          r === 0 ||
          c === 0 ||
          r === 2 ||
          c === 2 ||
          r === size - 1 ||
          c === size - 1 ||
          r === size - 3 ||
          c === size - 3;
        const isCenter =
          (r === 1 && c === 1) ||
          (r === 1 && c === size - 2) ||
          (r === size - 2 && c === 1);
        cells.push(isBorder || isCenter);
      } else {
        cells.push(((hash + r * 17 + c * 29 + r * c * 7) % 3) !== 0);
      }
    }
  }

  return (
    <div className="inline-flex flex-col items-center p-4 bg-white border border-[var(--border-hairline)] rounded-xl">
      <svg
        width="136"
        height="136"
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`Mobile ticket QR code for booking ${seed}`}
        className="text-[#141413]"
      >
        {cells.map((filled, idx) =>
          filled ? (
            <rect
              key={idx}
              x={idx % size}
              y={Math.floor(idx / size)}
              width="0.92"
              height="0.92"
              rx="0.12"
              fill="currentColor"
            />
          ) : null
        )}
      </svg>
      <span className="mt-2 font-mono text-[10px] text-[#5F5C56] tracking-wide">
        MOBILE TICKET · SCAN AT ENTRY
      </span>
    </div>
  );
};

export const BookingConfirmation: React.FC<BookingConfirmationProps> = ({ bookingId }) => {
  const { allBookings, bookings, showToast } = useApp();
  const { navigate } = useRouter();

  const booking =
    allBookings.find((b) => b.id === bookingId) ??
    bookings.find((b) => b.id === bookingId) ??
    bookings[0];

  if (!booking) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[var(--text-ink)]">
          Booking not found
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          We couldn’t find that booking in your account history.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--text-ink)] text-[var(--bg-canvas)] text-sm font-semibold cursor-pointer"
        >
          Return to Discover
        </button>
      </div>
    );
  }

  const handleAddToCalendar = () => {
    downloadCalendarEvent({
      title: booking.experienceTitle,
      location: `${booking.venueName}, ${booking.location}, ${booking.city}`,
      description: `DISTRICT Booking Confirmation (${booking.id}). ${booking.ticketCount} ticket(s).`,
      isoDate: booking.isoDate,
    });
    showToast('Calendar invite (.ics) downloaded');
  };

  const statusColor =
    booking.status === 'Cancelled'
      ? 'text-[var(--danger)]'
      : booking.status === 'Completed'
        ? 'text-[var(--text-muted)]'
        : 'text-[var(--positive)]';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-24">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
        {/* Top Confirmation Banner */}
        <div className="p-6 sm:p-8 border-b border-[var(--border-hairline)] text-center bg-[var(--bg-canvas)]">
          <div className="w-14 h-14 rounded-full bg-[var(--positive)]/12 text-[var(--positive)] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" strokeWidth={2} />
          </div>
          <p className={`mt-3 text-xs font-semibold ${statusColor}`}>
            Booking {booking.status.toLowerCase()}
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)]">
            You’re all set for {booking.city}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Booking ID:{' '}
            <span className="font-mono font-semibold text-[var(--text-ink)]">{booking.id}</span>
          </p>
        </div>

        {/* Ticket Body */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-4">
            <div>
              <p className="text-xs text-[var(--text-faint)]">Experience</p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--text-ink)]">
                {booking.experienceTitle}
              </h2>
              <p className="text-sm text-[var(--text-muted)] mt-0.5">
                {booking.venueName} · {booking.location}, {booking.city}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-[var(--border-subtle)] text-sm">
              <div>
                <dt className="text-xs text-[var(--text-faint)]">Date & time</dt>
                <dd className="mt-0.5 font-semibold text-[var(--text-ink)]">
                  {booking.date} · {booking.time}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-faint)]">Tickets</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                  {booking.ticketCount} {booking.ticketCount === 1 ? 'ticket' : 'tickets'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-faint)]">Guest name</dt>
                <dd className="mt-0.5 font-medium text-[var(--text-ink)] truncate">
                  {booking.attendeeName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-faint)]">Status</dt>
                <dd className={`mt-0.5 font-semibold ${statusColor}`}>{booking.status}</dd>
              </div>
              <div className="col-span-2 pt-2 border-t border-[var(--border-subtle)] flex items-baseline justify-between">
                <dt className="text-xs text-[var(--text-faint)]">Total amount</dt>
                <dd className="font-mono text-lg font-bold text-[var(--text-ink)] tabular-nums">
                  {formatINR(booking.totalAmount)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="md:col-span-5 flex flex-col items-center">
            <TicketQrVisual seed={booking.id} />
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 sm:px-8 py-5 bg-[var(--bg-canvas)] border-t border-[var(--border-hairline)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleAddToCalendar}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-ink)] text-sm font-medium text-[var(--text-ink)] cursor-pointer whitespace-nowrap"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Add to calendar</span>
          </button>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/activity')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-ink)] text-sm font-medium text-[var(--text-ink)] cursor-pointer whitespace-nowrap"
            >
              <Ticket className="w-4 h-4" />
              <span>View my bookings</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <HomeIcon className="w-4 h-4" />
              <span>Return to home</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
