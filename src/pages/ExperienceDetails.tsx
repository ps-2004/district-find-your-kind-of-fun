import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  Heart,
  Info,
  MapPin,
  Minus,
  Plus,
  Scale,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Star,
  Users,
} from 'lucide-react';
import { ExperienceCard } from '../components/ExperienceCard';
import { ExperienceImage } from '../components/ExperienceImage';
import { PriceBreakdown } from '../components/PriceBreakdown';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import {
  calculatePriceBreakdown,
  evaluateCancellationEligibility,
  formatINR,
} from '../utils/filtering';

interface ExperienceDetailsProps {
  experienceId: string;
}

export const ExperienceDetails: React.FC<ExperienceDetailsProps> = ({ experienceId }) => {
  const {
    experiences,
    getExperienceById,
    isFavourite,
    toggleFavourite,
    isCompared,
    toggleCompare,
    isInCart,
    upsertCartItem,
    openAddToPlanModal,
    recordRecentlyViewed,
    showToast,
  } = useApp();
  const { navigate, goBack } = useRouter();

  const experience = getExperienceById(experienceId);

  const [activeImage, setActiveImage] = useState(0);
  const [ticketCount, setTicketCount] = useState(2);
  const [selectedDate, setSelectedDate] = useState(experience?.date ?? '');
  const [selectedTime, setSelectedTime] = useState(experience?.time ?? '');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (experience) {
      recordRecentlyViewed(experience.id);
      setActiveImage(0);
      setTicketCount(2);
      setSelectedDate(experience.availableDates?.[0] ?? experience.date);
      setSelectedTime(experience.availableTimes?.[0] ?? experience.time);
      setOpenFaq(0);
    }
  }, [experience?.id, recordRecentlyViewed]);

  const similarExperiences = useMemo(() => {
    if (!experience) return [];
    return experiences
      .filter((e) => e.id !== experience.id && e.status !== 'Paused')
      .sort((a, b) => {
        const aScore =
          (a.city === experience.city ? 2 : 0) + (a.category === experience.category ? 2 : 0);
        const bScore =
          (b.city === experience.city ? 2 : 0) + (b.category === experience.category ? 2 : 0);
        return bScore - aScore;
      })
      .slice(0, 3);
  }, [experiences, experience]);

  if (!experience) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[var(--text-ink)]">
          Experience not found
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          The listing you requested is currently unavailable.
        </p>
        <button
          type="button"
          onClick={() => navigate('/explore')}
          className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--text-ink)] text-[var(--bg-canvas)] text-sm font-semibold cursor-pointer"
        >
          Back to Explore
        </button>
      </div>
    );
  }

  const gallery = experience.gallery.length > 0 ? experience.gallery : [experience.image];
  const availableDates =
    experience.availableDates && experience.availableDates.length > 0
      ? experience.availableDates
      : [experience.date];
  const availableTimes =
    experience.availableTimes && experience.availableTimes.length > 0
      ? experience.availableTimes
      : [experience.time];
  const saved = isFavourite(experience.id);
  const compared = isCompared(experience.id);
  const inCart = isInCart(experience.id);
  const isSoldOut = experience.status === 'Sold Out';
  const { total } = calculatePriceBreakdown(experience.price, ticketCount);
  const cancellation = evaluateCancellationEligibility({
    date: selectedDate || experience.date,
    time: selectedTime || experience.time,
    isoDate: experience.isoDate,
    cancellationPolicy: experience.cancellationPolicy,
  });

  const handleAddToCart = () => {
    if (isSoldOut) return;
    upsertCartItem(
      {
        experienceId: experience.id,
        date: selectedDate || experience.date,
        isoDate: experience.isoDate,
        time: selectedTime || experience.time,
        ticketCount,
        stepReached: 1,
      },
      { silent: true }
    );
    showToast(`Saved "${experience.title}" to Cart`, 'View Cart', () => navigate('/cart'));
  };

  const handleShare = async () => {
    const shareText = `${experience.title} (${experience.city}) — ${selectedDate || experience.date} at ${selectedTime || experience.time}, ${formatINR(experience.price)} on DISTRICT`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: experience.title,
          text: shareText,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
        showToast('Experience link copied to clipboard');
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const handleProceedToBooking = () => {
    if (isSoldOut) return;
    const params = new URLSearchParams({
      qty: String(ticketCount),
      date: selectedDate || experience.date,
      time: selectedTime || experience.time,
    });
    navigate(`/checkout/${experience.id}?${params.toString()}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-28 md:pb-12">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-4 mb-5">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-2 min-h-[42px] px-3 -ml-3 rounded-lg text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share experience"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs sm:text-sm font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFavourite(experience.id)}
            aria-pressed={saved}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              saved
                ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
            }`}
          >
            <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Editorial Details Left + Sticky Booking Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-8">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="aspect-[16/10] bg-[var(--bg-subtle)] rounded-2xl overflow-hidden border border-[var(--border-hairline)]">
              <ExperienceImage
                src={gallery[activeImage]}
                alt={experience.title}
                category={experience.category}
                className="w-full h-full object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={imgUrl + idx}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`w-24 aspect-[4/3] rounded-xl overflow-hidden border-2 transition-opacity shrink-0 cursor-pointer ${
                      activeImage === idx
                        ? 'border-[var(--accent)] opacity-100'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <ExperienceImage
                      src={imgUrl}
                      alt={`${experience.title} view ${idx + 1}`}
                      category={experience.category}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Unboxed Key Facts */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[var(--text-muted)]">
              <span className="font-medium text-[var(--text-ink)]">{experience.category}</span>
              <span aria-hidden="true">·</span>
              <span>{experience.indoorOutdoor}</span>
              <span aria-hidden="true">·</span>
              <span>{experience.experienceType}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[var(--text-ink)] tabular-nums">
                <Star className="w-3.5 h-3.5 fill-current text-[var(--text-ink)]" />
                {experience.rating.toFixed(1)} ({experience.reviewCount} reviews)
              </span>
              {isSoldOut && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[var(--danger)]">Sold out</span>
                </>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[var(--text-ink)] leading-tight [text-wrap:balance]">
              {experience.title}
            </h1>

            <p className="text-base text-[var(--text-body)] leading-relaxed">
              {experience.description}
            </p>

            {/* Scannable Key Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[var(--border-hairline)]">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[var(--text-faint)]">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Date</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--text-ink)]">
                  {selectedDate || experience.date}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[var(--text-faint)]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Time & Duration</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--text-ink)]">
                  {selectedTime || experience.time} · {experience.duration}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[var(--text-faint)]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Location</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--text-ink)]">
                  {experience.location}, {experience.city}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[var(--text-faint)]">
                  <Users className="w-3.5 h-3.5" />
                  <span>Group size</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--text-ink)]">
                  {experience.groupSizeLabel}
                </p>
              </div>
            </div>
          </div>

          {/* Highlights & What's Included */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[var(--border-hairline)]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-ink)] mb-3">
                Highlights
              </h2>
              <ul className="space-y-2.5 text-sm text-[var(--text-body)]">
                {experience.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-ink)] mb-3">
                What’s included
              </h2>
              <ul className="space-y-2.5 text-sm text-[var(--text-body)]">
                {experience.inclusions.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[var(--text-ink)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Venue & Distance */}
          <div className="pt-6 border-t border-[var(--border-hairline)] space-y-2">
            <h2 className="font-display text-lg font-semibold text-[var(--text-ink)]">
              Venue details
            </h2>
            <p className="text-sm font-medium text-[var(--text-ink)]">{experience.venueName}</p>
            <p className="text-sm text-[var(--text-muted)]">
              {experience.venueAddress} <span aria-hidden="true">·</span>{' '}
              <span className="tabular-nums">{experience.distance} km</span> from central{' '}
              {experience.city}
            </p>
          </div>

          {/* Important Information & Cancellation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[var(--border-hairline)]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-ink)] mb-2.5">
                Important information
              </h2>
              <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                {experience.importantInfo.map((note) => (
                  <li key={note} className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-[var(--text-faint)] shrink-0 mt-0.5" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-ink)] mb-2.5">
                Cancellation & rescheduling
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2.5">
                  {cancellation.possible ? (
                    <ShieldCheck className="w-4 h-4 text-[var(--positive)] shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <p
                      className={`text-sm font-semibold ${
                        cancellation.possible
                          ? 'text-[var(--positive)]'
                          : 'text-[var(--danger)]'
                      }`}
                    >
                      {cancellation.statusLabel}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                      {cancellation.detailMessage}
                    </p>
                    <p className="text-xs text-[var(--text-faint)] leading-relaxed">
                      Policy: {experience.cancellationPolicy}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* FAQ Accordion */}
          {experience.faqs.length > 0 && (
            <div className="pt-6 border-t border-[var(--border-hairline)]">
              <h2 className="font-display text-lg font-semibold text-[var(--text-ink)] mb-3">
                Frequently asked questions
              </h2>
              <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                {experience.faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.question}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full flex items-center justify-between gap-4 py-4 text-left text-sm font-medium text-[var(--text-ink)] cursor-pointer"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform duration-150 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="pb-4 text-sm text-[var(--text-muted)] leading-relaxed">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Sticky Contiguous Booking Module */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <p className="text-xs text-[var(--text-faint)]">Ticket price</p>
                <p className="font-mono text-2xl font-bold text-[var(--text-ink)] tabular-nums">
                  {formatINR(experience.price)}
                  <span className="font-sans text-xs font-normal text-[var(--text-muted)]">
                    {' '}
                    / person
                  </span>
                </p>
              </div>
              <span
                className={`text-xs font-semibold ${
                  isSoldOut ? 'text-[var(--danger)]' : 'text-[var(--positive)]'
                }`}
              >
                {isSoldOut ? 'Sold out' : 'Available'}
              </span>
            </div>

            {/* Selectable Date & Time */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="detail-date-select"
                  className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5"
                >
                  Select date
                </label>
                <select
                  id="detail-date-select"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  disabled={isSoldOut}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] disabled:opacity-50 cursor-pointer"
                >
                  {availableDates.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  Select time slot
                </span>
                <div className="flex flex-wrap gap-2">
                  {availableTimes.map((t) => {
                    const active = selectedTime === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={isSoldOut}
                        onClick={() => setSelectedTime(t)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                          active
                            ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                            : 'bg-[var(--bg-canvas)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Ticket Quantity Selector */}
            <div className="flex items-center justify-between pt-1">
              <div>
                <p className="text-sm font-semibold text-[var(--text-ink)]">Tickets</p>
                <p className="text-xs text-[var(--text-muted)]">Max 10 per booking</p>
              </div>
              <div className="inline-flex items-center gap-2 border border-[var(--border-hairline)] rounded-xl p-1 bg-[var(--bg-canvas)]">
                <button
                  type="button"
                  onClick={() => setTicketCount((c) => Math.max(1, c - 1))}
                  disabled={ticketCount <= 1 || isSoldOut}
                  aria-label="Decrease ticket count"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-ink)] hover:bg-[var(--bg-surface)] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-7 text-center font-mono text-sm font-semibold text-[var(--text-ink)] tabular-nums">
                  {ticketCount}
                </span>
                <button
                  type="button"
                  onClick={() => setTicketCount((c) => Math.min(10, c + 1))}
                  disabled={ticketCount >= 10 || isSoldOut}
                  aria-label="Increase ticket count"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-ink)] hover:bg-[var(--bg-surface)] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <PriceBreakdown pricePerTicket={experience.price} ticketCount={ticketCount} compact />

            {/* Live Cancellation Status for Selected Slot */}
            <div className="flex items-start gap-2 text-xs px-3 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)]">
              {cancellation.possible ? (
                <ShieldCheck className="w-4 h-4 text-[var(--positive)] shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p
                  className={`font-semibold ${
                    cancellation.possible ? 'text-[var(--positive)]' : 'text-[var(--danger)]'
                  }`}
                >
                  {cancellation.statusLabel}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                  {cancellation.detailMessage}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleProceedToBooking}
                disabled={isSoldOut}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {isSoldOut ? 'Currently sold out' : `Book tickets · ${formatINR(total)}`}
              </button>

              <button
                type="button"
                disabled={isSoldOut}
                onClick={inCart ? () => navigate('/cart') : handleAddToCart}
                className={`w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  inCart
                    ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{inCart ? 'In Cart · View Cart' : 'Add to Cart'}</span>
              </button>
            </div>

            {/* Secondary Decision Actions */}
            <div className="pt-3 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => toggleCompare(experience.id)}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  compared
                    ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
                }`}
              >
                {compared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
                <span>{compared ? 'In Compare' : 'Compare'}</span>
              </button>

              <button
                type="button"
                onClick={() => openAddToPlanModal(experience.id)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>Add to Plan</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Similar Experiences */}
      {similarExperiences.length > 0 && (
        <section className="mt-14 pt-8 border-t border-[var(--border-hairline)] space-y-5">
          <h2 className="font-display text-2xl font-bold text-[var(--text-ink)]">
            Similar experiences
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similarExperiences.map((sim) => (
              <ExperienceCard key={sim.id} experience={sim} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Booking CTA */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] px-4 py-3">
        <div className="flex items-center justify-between gap-4 max-w-lg mx-auto">
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">
              {ticketCount} {ticketCount === 1 ? 'ticket' : 'tickets'} · Total
            </p>
            <p className="font-mono text-lg font-bold text-[var(--text-ink)] tabular-nums">
              {formatINR(total)}
            </p>
          </div>
          <button
            type="button"
            disabled={isSoldOut}
            onClick={handleProceedToBooking}
            className="flex-1 max-w-[210px] min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {isSoldOut ? 'Sold out' : 'Book tickets'}
          </button>
        </div>
      </div>
    </div>
  );
};
