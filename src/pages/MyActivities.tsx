import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarHeart,
  Clock,
  Heart,
  Sparkles,
  Ticket,
  Trash2,
} from 'lucide-react';
import { ExperienceCard } from '../components/ExperienceCard';
import { ExperienceImage } from '../components/ExperienceImage';
import { Modal } from '../components/Modal';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { Experience } from '../types';
import { evaluateCancellationEligibility, formatINR } from '../utils/filtering';

type ActivityTab = 'bookings' | 'saved' | 'plans' | 'recent';
type BookingFilter = 'all' | 'Confirmed' | 'Completed' | 'Cancelled';

export const MyActivities: React.FC = () => {
  const {
    experiences,
    favourites,
    plans,
    aiPlans,
    bookings,
    recentlyViewedIds,
    cancelBooking,
    deleteAIPlan,
    clearRecentlyViewed,
  } = useApp();
  const { navigate } = useRouter();

  const [activeTab, setActiveTab] = useState<ActivityTab>('bookings');
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>('all');
  const [bookingToCancel, setBookingToCancel] = useState<string | null>(null);
  const [aiPlanToDelete, setAiPlanToDelete] = useState<string | null>(null);

  const savedExperiences = useMemo(
    () =>
      favourites
        .map((id) => experiences.find((e) => e.id === id))
        .filter((e): e is Experience => Boolean(e)),
    [favourites, experiences]
  );

  const recentExperiences = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => experiences.find((e) => e.id === id))
        .filter((e): e is Experience => Boolean(e)),
    [recentlyViewedIds, experiences]
  );

  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'all') return bookings;
    return bookings.filter((b) => b.status === bookingFilter);
  }, [bookings, bookingFilter]);

  const bookingCounts = useMemo(
    () => ({
      all: bookings.length,
      Confirmed: bookings.filter((b) => b.status === 'Confirmed').length,
      Completed: bookings.filter((b) => b.status === 'Completed').length,
      Cancelled: bookings.filter((b) => b.status === 'Cancelled').length,
    }),
    [bookings]
  );

  const tabs: { id: ActivityTab; label: string; count: number }[] = [
    { id: 'bookings', label: 'My Bookings', count: bookings.length },
    { id: 'saved', label: 'Saved Experiences', count: savedExperiences.length },
    { id: 'plans', label: 'My Plans', count: plans.length + aiPlans.length },
    { id: 'recent', label: 'Recently Viewed', count: recentExperiences.length },
  ];

  const bookingSubFilters: { id: BookingFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: bookingCounts.all },
    { id: 'Confirmed', label: 'Upcoming', count: bookingCounts.Confirmed },
    { id: 'Completed', label: 'Completed', count: bookingCounts.Completed },
    { id: 'Cancelled', label: 'Cancelled', count: bookingCounts.Cancelled },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7">
      <div>
        <p className="text-xs font-medium text-[var(--text-muted)]">
          Bookings, bookmarks & itineraries
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)] tracking-tight">
          My Activities
        </h1>
      </div>

      {/* Primary Tabs */}
      <div
        role="tablist"
        aria-label="Activity sections"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-[var(--border-hairline)] pb-3"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              {tab.label}{' '}
              <span
                className={`font-mono text-xs tabular-nums ${
                  active ? 'opacity-80' : 'text-[var(--text-faint)]'
                }`}
              >
                ({tab.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB: MY BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="space-y-5">
          {bookings.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {bookingSubFilters.map((f) => {
                const active = bookingFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBookingFilter(f.id)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-body)] hover:text-[var(--text-ink)]'
                    }`}
                  >
                    {f.label}{' '}
                    <span className="font-mono tabular-nums opacity-85">({f.count})</span>
                  </button>
                );
              })}
            </div>
          )}

          {bookings.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center max-w-lg mx-auto">
              <Ticket className="w-8 h-8 text-[var(--text-faint)] mx-auto mb-3" strokeWidth={1.6} />
              <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                No bookings yet
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Discover experiences and plan your next outing.
              </p>
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
              >
                Explore experiences
              </button>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center max-w-lg mx-auto">
              <p className="font-display text-base font-bold text-[var(--text-ink)]">
                No {bookingFilter === 'Confirmed' ? 'upcoming' : bookingFilter.toLowerCase()} bookings
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Switch to “All” to view your complete booking history.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((booking) => {
                const isConfirmed = booking.status === 'Confirmed';
                const linkedExperience = experiences.find((e) => e.id === booking.experienceId);
                const cancellation = isConfirmed
                  ? evaluateCancellationEligibility({
                      date: booking.date,
                      time: booking.time,
                      isoDate: booking.isoDate,
                      cancellationPolicy: linkedExperience?.cancellationPolicy,
                    })
                  : null;
                const statusColor =
                  booking.status === 'Cancelled'
                    ? 'text-[var(--danger)]'
                    : booking.status === 'Completed'
                      ? 'text-[var(--text-muted)]'
                      : 'text-[var(--positive)]';
                return (
                  <div
                    key={booking.id}
                    className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 justify-between"
                  >
                    <div className="flex gap-4">
                      <div className="w-24 h-20 rounded-xl overflow-hidden bg-[var(--bg-subtle)] shrink-0">
                        <ExperienceImage
                          src={booking.experienceImage}
                          alt={booking.experienceTitle}
                          category={booking.category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-[var(--text-ink)]">
                            {booking.id}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${statusColor}`}>
                            {booking.status === 'Confirmed' ? 'Upcoming · Confirmed' : booking.status}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-lg font-bold text-[var(--text-ink)]">
                          {booking.experienceTitle}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {booking.date} · {booking.time} · {booking.venueName}, {booking.city}
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {booking.ticketCount} {booking.ticketCount === 1 ? 'ticket' : 'tickets'} ·{' '}
                          <span className="font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                            {formatINR(booking.totalAmount)}
                          </span>
                        </p>
                        {cancellation && (
                          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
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
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/confirmation/${booking.id}`)}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--text-ink)] hover:opacity-90 text-[var(--bg-canvas)] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        View ticket
                      </button>
                      {isConfirmed && cancellation?.possible && (
                        <button
                          type="button"
                          onClick={() => setBookingToCancel(booking.id)}
                          className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-[var(--text-faint)] hover:text-[var(--danger)] cursor-pointer whitespace-nowrap"
                        >
                          Cancel booking
                        </button>
                      )}
                      {isConfirmed && cancellation && !cancellation.possible && (
                        <span className="text-xs font-semibold text-[var(--danger)] px-1 whitespace-nowrap">
                          No cancellation
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: SAVED EXPERIENCES */}
      {activeTab === 'saved' && (
        <div>
          {savedExperiences.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center max-w-lg mx-auto">
              <Heart className="w-8 h-8 text-[var(--text-faint)] mx-auto mb-3" strokeWidth={1.6} />
              <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                No saved experiences yet
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Tap the heart icon on any experience card to bookmark it for later.
              </p>
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
              >
                Explore experiences
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {savedExperiences.map((exp) => (
                <ExperienceCard key={exp.id} experience={exp} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: MY PLANS (Group Plans + Saved AI Plans) */}
      {activeTab === 'plans' && (
        <div className="space-y-8">
          {/* Group Plans Section */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
                Group Plans ({plans.length})
              </h2>
              <button
                type="button"
                onClick={() => navigate('/plans')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] cursor-pointer"
              >
                <span>Manage group plans</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {plans.length === 0 ? (
              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center">
                <CalendarHeart
                  className="w-8 h-8 text-[var(--text-faint)] mx-auto mb-2.5"
                  strokeWidth={1.6}
                />
                <p className="font-display text-base font-bold text-[var(--text-ink)]">
                  No group plans yet
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Create a group plan to shortlist options, estimate budgets, and vote with friends.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/plans')}
                  className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold cursor-pointer"
                >
                  Create a group plan
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {plans.map((plan) => {
                  const preferred = experiences.find((e) => e.id === plan.preferredExperienceId);
                  return (
                    <div
                      key={plan.id}
                      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {plan.outingDate} · {plan.groupType} ({plan.groupSize ?? 4} members) ·{' '}
                          {plan.experienceIds.length} options
                        </p>
                        <h3 className="mt-1 font-display text-xl font-bold text-[var(--text-ink)]">
                          {plan.name}
                        </h3>
                        {preferred && (
                          <p className="mt-2 text-sm text-[var(--text-body)]">
                            Preferred pick: <span className="font-semibold">{preferred.title}</span>
                          </p>
                        )}
                        {plan.notes && (
                          <p className="mt-1.5 text-xs text-[var(--text-muted)] line-clamp-2">
                            {plan.notes}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/plans')}
                        className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] cursor-pointer"
                      >
                        <span>Open plan</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Saved AI Weekend Itineraries */}
          <section className="space-y-4 pt-6 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[var(--accent)]" />
                <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
                  Saved AI Weekend Plans ({aiPlans.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/planner')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] cursor-pointer"
              >
                <span>Open AI Planner</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {aiPlans.length === 0 ? (
              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center">
                <Sparkles
                  className="w-8 h-8 text-[var(--text-faint)] mx-auto mb-2.5"
                  strokeWidth={1.6}
                />
                <p className="font-display text-base font-bold text-[var(--text-ink)]">
                  No saved AI itineraries yet
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Use the AI Weekend Planner to build a complete morning-to-evening schedule from
                  local experiences.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/planner')}
                  className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--text-ink)] text-[var(--bg-canvas)] text-sm font-semibold cursor-pointer"
                >
                  Generate an itinerary
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {aiPlans.map((aiPlan) => (
                  <div
                    key={aiPlan.id}
                    className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {aiPlan.city} · {aiPlan.date} · {aiPlan.groupSize}{' '}
                          {aiPlan.groupSize === 1 ? 'person' : 'people'} · {aiPlan.occasion}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-bold text-[var(--text-ink)]">
                          {aiPlan.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAiPlanToDelete(aiPlan.id)}
                        aria-label={`Delete ${aiPlan.title}`}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:text-[var(--danger)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                      {aiPlan.summary}
                    </p>

                    <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                      {aiPlan.stops.map((stop) => {
                        const exp = experiences.find((e) => e.id === stop.experienceId);
                        if (!exp) return null;
                        return (
                          <button
                            key={`${aiPlan.id}-${stop.order}-${stop.experienceId}`}
                            type="button"
                            onClick={() => navigate(`/experience/${exp.id}`)}
                            className="w-full flex items-center justify-between gap-3 text-left text-xs py-1.5 hover:text-[var(--accent)] cursor-pointer"
                          >
                            <span className="truncate">
                              <span className="font-semibold text-[var(--accent)]">
                                {stop.timeSlot}:
                              </span>{' '}
                              <span className="font-medium text-[var(--text-ink)]">
                                {exp.title}
                              </span>
                            </span>
                            <span className="font-mono font-semibold text-[var(--text-muted)] tabular-nums shrink-0">
                              {formatINR(exp.price)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>
                        Est. per person:{' '}
                        <strong className="font-mono text-[var(--text-ink)] tabular-nums">
                          {formatINR(aiPlan.estimatedCostPerPerson)}
                        </strong>
                      </span>
                      <span>
                        Group total:{' '}
                        <strong className="font-mono text-[var(--text-ink)] tabular-nums">
                          {formatINR(aiPlan.totalEstimatedGroupBudget)}
                        </strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: RECENTLY VIEWED */}
      {activeTab === 'recent' && (
        <div className="space-y-4">
          {recentExperiences.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center max-w-lg mx-auto">
              <Clock className="w-8 h-8 text-[var(--text-faint)] mx-auto mb-3" strokeWidth={1.6} />
              <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                No recently viewed experiences
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Experiences you open will appear here automatically so you never lose track.
              </p>
            </div>
          ) : (
            <>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={clearRecentlyViewed}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear history</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {recentExperiences.map((exp) => (
                  <ExperienceCard key={exp.id} experience={exp} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Cancel Booking Confirmation Modal */}
      <Modal
        isOpen={Boolean(bookingToCancel)}
        onClose={() => setBookingToCancel(null)}
        title="Cancel this booking?"
        subtitle={bookingToCancel ? `Booking ID: ${bookingToCancel}` : undefined}
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setBookingToCancel(null)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-ink)] cursor-pointer"
            >
              Keep booking
            </button>
            <button
              type="button"
              onClick={() => {
                if (bookingToCancel) cancelBooking(bookingToCancel);
                setBookingToCancel(null);
              }}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--danger)] hover:opacity-90 text-white text-sm font-semibold cursor-pointer"
            >
              Cancel booking
            </button>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-muted)] leading-relaxed">
          Your booking status will be updated to Cancelled immediately. You can still view the
          record in your Cancelled tab.
        </p>
      </Modal>

      {/* Delete Saved AI Plan Confirmation Modal */}
      <Modal
        isOpen={Boolean(aiPlanToDelete)}
        onClose={() => setAiPlanToDelete(null)}
        title="Remove saved AI itinerary?"
        subtitle="This removes the itinerary from your My Plans list."
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setAiPlanToDelete(null)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-ink)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (aiPlanToDelete) deleteAIPlan(aiPlanToDelete);
                setAiPlanToDelete(null);
              }}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--danger)] hover:opacity-90 text-white text-sm font-semibold cursor-pointer"
            >
              Remove plan
            </button>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-muted)] leading-relaxed">
          You can always generate a fresh weekend plan anytime from the AI Weekend Planner.
        </p>
      </Modal>
    </div>
  );
};
