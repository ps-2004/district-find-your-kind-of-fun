import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { ExperienceImage } from '../components/ExperienceImage';
import { Modal } from '../components/Modal';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { CartItem, Experience } from '../types';
import {
  calculatePriceBreakdown,
  evaluateCancellationEligibility,
  formatINR,
} from '../utils/filtering';

interface HydratedCartItem {
  cartItem: CartItem;
  experience: Experience;
}

export const Cart: React.FC = () => {
  const {
    cart,
    experiences,
    profile,
    updateCartItemQuantity,
    removeFromCart,
    clearCart,
    createBooking,
    showToast,
  } = useApp();
  const { navigate } = useRouter();

  const [bulkCheckoutOpen, setBulkCheckoutOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [attendeeName, setAttendeeName] = useState(profile.name);
  const [attendeeEmail, setAttendeeEmail] = useState(profile.email);
  const [attendeePhone, setAttendeePhone] = useState(profile.phone);
  const [formError, setFormError] = useState('');

  const items = useMemo<HydratedCartItem[]>(() => {
    return cart
      .map((cartItem) => {
        const experience = experiences.find((e) => e.id === cartItem.experienceId);
        if (!experience || experience.status === 'Paused') return null;
        return { cartItem, experience };
      })
      .filter((entry): entry is HydratedCartItem => Boolean(entry));
  }, [cart, experiences]);

  const totals = useMemo(() => {
    return items.reduce(
      (acc, { cartItem, experience }) => {
        if (experience.status === 'Sold Out') return acc;
        const b = calculatePriceBreakdown(experience.price, cartItem.ticketCount);
        return {
          tickets: acc.tickets + cartItem.ticketCount,
          subtotal: acc.subtotal + b.subtotal,
          convenienceFee: acc.convenienceFee + b.convenienceFee,
          gstAmount: acc.gstAmount + b.gstAmount,
          total: acc.total + b.total,
          bookableCount: acc.bookableCount + 1,
        };
      },
      { tickets: 0, subtotal: 0, convenienceFee: 0, gstAmount: 0, total: 0, bookableCount: 0 }
    );
  }, [items]);

  const handleResumeCheckout = (entry: HydratedCartItem) => {
    const params = new URLSearchParams({
      qty: String(entry.cartItem.ticketCount),
      date: entry.cartItem.date,
      time: entry.cartItem.time,
    });
    navigate(`/checkout/${entry.experience.id}?${params.toString()}`);
  };

  const handleConfirmAll = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = attendeeName.trim();
    const trimmedEmail = attendeeEmail.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setFormError('Please enter the primary attendee’s full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    setFormError('');

    const bookable = items.filter((entry) => entry.experience.status !== 'Sold Out');
    let lastBookingId = '';
    bookable.forEach(({ cartItem, experience }) => {
      const b = calculatePriceBreakdown(experience.price, cartItem.ticketCount);
      const created = createBooking({
        experienceId: experience.id,
        experienceTitle: experience.title,
        experienceImage: experience.image,
        category: experience.category,
        city: experience.city,
        venueName: experience.venueName,
        location: experience.location,
        date: cartItem.date,
        isoDate: cartItem.isoDate || experience.isoDate,
        time: cartItem.time,
        ticketCount: cartItem.ticketCount,
        pricePerTicket: experience.price,
        convenienceFee: b.convenienceFee,
        gstAmount: b.gstAmount,
        totalAmount: b.total,
        attendeeName: trimmedName,
        attendeeEmail: trimmedEmail,
        attendeePhone: attendeePhone.trim() || '+91 98100 00214',
      });
      lastBookingId = created.id;
    });

    setBulkCheckoutOpen(false);
    if (bookable.length === 1 && lastBookingId) {
      showToast(`Booking ${lastBookingId} confirmed`);
      navigate(`/confirmation/${lastBookingId}`, { replace: true });
    } else {
      showToast(`Confirmed ${bookable.length} bookings from your Cart`);
      navigate('/activity', { replace: true });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Saved & in-progress bookings <span aria-hidden="true">·</span> Pick up right where you
            left off
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)] tracking-tight">
            Your Cart
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)] max-w-2xl">
            Bookings you start or add to cart stay saved here so you can review schedules, check
            live cancellation windows, and finish whenever you’re ready.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs sm:text-sm font-medium text-[var(--text-muted)] hover:text-[var(--danger)] hover:border-[var(--danger)] cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear cart</span>
          </button>
        )}
      </div>

      {/* Empty State or Split Layout */}
      {items.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center max-w-xl mx-auto">
          <ShoppingBag
            className="w-9 h-9 text-[var(--text-faint)] mx-auto mb-3"
            strokeWidth={1.6}
          />
          <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
            Your cart is empty
          </h2>
          <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
            Add experiences to your cart or start a booking — if you step away before confirming,
            your draft booking will appear right here.
          </p>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
          >
            Explore experiences
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((entry) => {
              const { cartItem, experience } = entry;
              const isSoldOut = experience.status === 'Sold Out';
              const itemBreakdown = calculatePriceBreakdown(experience.price, cartItem.ticketCount);
              const cancellation = evaluateCancellationEligibility({
                date: cartItem.date,
                time: cartItem.time,
                isoDate: cartItem.isoDate || experience.isoDate,
                cancellationPolicy: experience.cancellationPolicy,
              });

              return (
                <div
                  key={cartItem.id}
                  className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/experience/${experience.id}`)}
                    className="w-full sm:w-44 aspect-[16/10] sm:aspect-[4/3] rounded-xl overflow-hidden bg-[var(--bg-subtle)] shrink-0 cursor-pointer"
                  >
                    <ExperienceImage
                      src={experience.image}
                      alt={experience.title}
                      category={experience.category}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-[var(--text-muted)]">
                            {experience.category} · {experience.city}
                            {isSoldOut && (
                              <span className="ml-2 font-semibold text-[var(--danger)]">
                                · Sold out
                              </span>
                            )}
                          </p>
                          <button
                            type="button"
                            onClick={() => navigate(`/experience/${experience.id}`)}
                            className="mt-0.5 font-display text-lg font-bold text-[var(--text-ink)] hover:text-[var(--accent)] text-left leading-snug cursor-pointer"
                          >
                            {experience.title}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(cartItem.id)}
                          aria-label={`Remove ${experience.title} from cart`}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:text-[var(--danger)] hover:bg-[var(--bg-subtle)] shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[var(--text-ink)]" />
                          {cartItem.date}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[var(--text-ink)]" />
                          {cartItem.time}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[var(--text-ink)]" />
                          {experience.venueName}
                        </span>
                      </div>

                      {/* Real-time Cancellation Eligibility */}
                      <div className="flex items-start gap-2 text-xs pt-0.5">
                        {cancellation.possible ? (
                          <ShieldCheck className="w-4 h-4 text-[var(--positive)] shrink-0 mt-0.5" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
                        )}
                        <p className="text-[var(--text-muted)] leading-relaxed">
                          <span
                            className={`font-semibold ${
                              cancellation.possible
                                ? 'text-[var(--positive)]'
                                : 'text-[var(--danger)]'
                            }`}
                          >
                            {cancellation.statusLabel}
                          </span>{' '}
                          — {cancellation.detailMessage}
                        </p>
                      </div>
                    </div>

                    {/* Quantity + Price + Resume Booking */}
                    <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="inline-flex items-center gap-1.5 border border-[var(--border-hairline)] rounded-xl p-1 bg-[var(--bg-canvas)]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItemQuantity(cartItem.id, cartItem.ticketCount - 1)
                            }
                            disabled={cartItem.ticketCount <= 1 || isSoldOut}
                            aria-label="Decrease ticket count"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-ink)] hover:bg-[var(--bg-surface)] disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center font-mono text-xs font-semibold text-[var(--text-ink)] tabular-nums">
                            {cartItem.ticketCount}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItemQuantity(cartItem.id, cartItem.ticketCount + 1)
                            }
                            disabled={cartItem.ticketCount >= 10 || isSoldOut}
                            aria-label="Increase ticket count"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-ink)] hover:bg-[var(--bg-surface)] disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div>
                          <p className="font-mono text-sm font-bold text-[var(--text-ink)] tabular-nums">
                            {formatINR(itemBreakdown.total)}
                          </p>
                          <p className="text-[11px] text-[var(--text-faint)] tabular-nums">
                            {formatINR(experience.price)} × {cartItem.ticketCount} + fees
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isSoldOut}
                        onClick={() => handleResumeCheckout(entry)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{isSoldOut ? 'Sold out' : 'Continue booking'}</span>
                        {!isSoldOut && <ArrowRight className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Combined Cart Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                  Order summary
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                  {totals.bookableCount}{' '}
                  {totals.bookableCount === 1 ? 'experience' : 'experiences'} · {totals.tickets}{' '}
                  {totals.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
              </div>

              <dl className="space-y-2.5 text-sm border-y border-[var(--border-subtle)] py-4">
                <div className="flex justify-between">
                  <dt className="text-[var(--text-muted)]">Tickets subtotal</dt>
                  <dd className="font-mono font-medium text-[var(--text-ink)] tabular-nums">
                    {formatINR(totals.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-muted)]">Convenience fee (8%)</dt>
                  <dd className="font-mono font-medium text-[var(--text-ink)] tabular-nums">
                    {formatINR(totals.convenienceFee)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-muted)]">GST on fee (18%)</dt>
                  <dd className="font-mono font-medium text-[var(--text-ink)] tabular-nums">
                    {formatINR(totals.gstAmount)}
                  </dd>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-[var(--border-subtle)]">
                  <dt className="font-semibold text-[var(--text-ink)]">Total</dt>
                  <dd className="font-mono text-base font-bold text-[var(--text-ink)] tabular-nums">
                    {formatINR(totals.total)}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                disabled={totals.bookableCount === 0}
                onClick={() => {
                  setAttendeeName(profile.name);
                  setAttendeeEmail(profile.email);
                  setAttendeePhone(profile.phone);
                  setFormError('');
                  setBulkCheckoutOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {totals.bookableCount === 1
                    ? `Confirm booking · ${formatINR(totals.total)}`
                    : `Book all (${totals.bookableCount}) · ${formatINR(totals.total)}`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-ink)] text-xs font-semibold text-[var(--text-ink)] transition-colors cursor-pointer"
              >
                Continue browsing experiences
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Confirm All Cart Bookings Modal */}
      <Modal
        isOpen={bulkCheckoutOpen}
        onClose={() => setBulkCheckoutOpen(false)}
        title={`Confirm ${totals.bookableCount === 1 ? 'booking' : `${totals.bookableCount} bookings`}`}
        subtitle={`Total ${formatINR(totals.total)} for ${totals.tickets} ${totals.tickets === 1 ? 'ticket' : 'tickets'}`}
      >
        <form onSubmit={handleConfirmAll} className="space-y-4">
          <div>
            <label
              htmlFor="cart-guest-name"
              className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
            >
              Attendee full name
            </label>
            <input
              id="cart-guest-name"
              type="text"
              required
              value={attendeeName}
              onChange={(e) => setAttendeeName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="cart-guest-email"
              className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
            >
              Email address
            </label>
            <input
              id="cart-guest-email"
              type="email"
              required
              value={attendeeEmail}
              onChange={(e) => setAttendeeEmail(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="cart-guest-phone"
              className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
            >
              Phone number (optional)
            </label>
            <input
              id="cart-guest-phone"
              type="tel"
              value={attendeePhone}
              onChange={(e) => setAttendeePhone(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
            />
          </div>

          {formError && <p className="text-xs font-medium text-[var(--danger)]">{formError}</p>}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setBulkCheckoutOpen(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
            >
              Confirm · {formatINR(totals.total)}
            </button>
          </div>
        </form>
      </Modal>

      {/* Clear Cart Confirmation Modal */}
      <Modal
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        title="Clear your cart?"
        subtitle={`Remove all ${items.length} pending ${items.length === 1 ? 'booking' : 'bookings'} from your cart?`}
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setClearConfirmOpen(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-ink)] cursor-pointer"
            >
              Keep items
            </button>
            <button
              type="button"
              onClick={() => {
                clearCart();
                setClearConfirmOpen(false);
              }}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--danger)] hover:opacity-90 text-white text-sm font-semibold cursor-pointer"
            >
              Clear cart
            </button>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-muted)] leading-relaxed">
          Your confirmed bookings and saved experiences will remain untouched.
        </p>
      </Modal>
    </div>
  );
};
