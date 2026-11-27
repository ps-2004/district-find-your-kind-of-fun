import React, { useMemo } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Check,
  Heart,
  Plus,
  Scale,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ExperienceImage } from '../components/ExperienceImage';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { Experience } from '../types';
import {
  evaluateCancellationEligibility,
  formatINR,
  getMatchReasons,
} from '../utils/filtering';

export const Shortlist: React.FC = () => {
  const {
    experiences,
    profile,
    compareIds,
    favourites,
    selectedCity,
    isFavourite,
    toggleFavourite,
    toggleCompare,
    removeFromCompare,
    clearCompare,
    openAddToPlanModal,
  } = useApp();
  const { navigate } = useRouter();

  const comparedItems = useMemo(
    () =>
      compareIds
        .map((id) => experiences.find((e) => e.id === id))
        .filter((e): e is Experience => Boolean(e)),
    [compareIds, experiences]
  );

  // Candidates user can quickly add to fill remaining slots (prioritize Saved, then same city)
  const quickAddCandidates = useMemo(() => {
    const remaining = experiences.filter(
      (e) => !compareIds.includes(e.id) && e.status !== 'Paused'
    );
    return remaining
      .sort((a, b) => {
        const aFav = favourites.includes(a.id) ? 3 : 0;
        const bFav = favourites.includes(b.id) ? 3 : 0;
        const aCity = a.city === selectedCity ? 2 : 0;
        const bCity = b.city === selectedCity ? 2 : 0;
        return bFav + bCity - (aFav + aCity);
      })
      .slice(0, 6);
  }, [experiences, compareIds, favourites, selectedCity]);

  const lowestPrice = useMemo(() => {
    if (comparedItems.length < 2) return null;
    return Math.min(...comparedItems.map((e) => e.price));
  }, [comparedItems]);

  const highestRating = useMemo(() => {
    if (comparedItems.length < 2) return null;
    return Math.max(...comparedItems.map((e) => e.rating));
  }, [comparedItems]);

  const nearestDistance = useMemo(() => {
    if (comparedItems.length < 2) return null;
    return Math.min(...comparedItems.map((e) => e.distance));
  }, [comparedItems]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Side-by-side comparison <span aria-hidden="true">·</span> Up to 3 options
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)] tracking-tight">
            Shortlist & Compare
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)] max-w-2xl">
            Compare price, distance, schedule, highlights, indoor/outdoor setting, cancellation
            terms, and group fit in one place.
          </p>
        </div>

        {comparedItems.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs sm:text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear comparison</span>
          </button>
        )}
      </div>

      {/* Comparison Matrix */}
      {comparedItems.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center max-w-xl mx-auto">
          <Scale className="w-9 h-9 text-[var(--text-faint)] mx-auto mb-3" strokeWidth={1.6} />
          <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
            Your comparison tray is empty
          </h2>
          <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
            Tap “Compare” on up to three experiences anywhere in DISTRICT—or pick from the
            suggestions below—to evaluate them side by side.
          </p>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
          >
            Browse experiences
          </button>
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-hairline)]">
                  <th
                    scope="col"
                    className="w-44 sm:w-52 p-4 sm:p-5 align-bottom bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 z-10 border-r border-[var(--border-hairline)]"
                  >
                    Comparing {comparedItems.length} of 3
                  </th>
                  {comparedItems.map((exp) => {
                    const matchReasons = getMatchReasons(exp, profile);
                    const matchesPrefs = matchReasons.length > 0;
                    const saved = isFavourite(exp.id);
                    return (
                      <th
                        key={exp.id}
                        scope="col"
                        className="p-4 sm:p-5 align-top min-w-[235px] border-r last:border-r-0 border-[var(--border-subtle)]"
                      >
                        <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[var(--bg-subtle)] mb-3">
                          <ExperienceImage
                            src={exp.image}
                            alt={exp.title}
                            category={exp.category}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleFavourite(exp.id)}
                              aria-label={saved ? `Unsave ${exp.title}` : `Save ${exp.title}`}
                              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                                saved
                                  ? 'bg-[var(--accent)] text-white'
                                  : 'bg-[var(--bg-surface)]/95 text-[var(--text-ink)] hover:bg-[var(--text-ink)] hover:text-[var(--bg-canvas)]'
                              }`}
                            >
                              <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCompare(exp.id)}
                              aria-label={`Remove ${exp.title} from comparison`}
                              className="w-8 h-8 rounded-full bg-[var(--bg-surface)]/95 text-[var(--text-ink)] flex items-center justify-center hover:bg-[var(--text-ink)] hover:text-[var(--bg-canvas)] transition-colors cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigate(`/experience/${exp.id}`)}
                          className="font-display text-base font-bold text-[var(--text-ink)] hover:text-[var(--accent)] text-left leading-snug cursor-pointer"
                        >
                          {exp.title}
                        </button>
                        <p className="mt-0.5 text-xs font-normal text-[var(--text-muted)]">
                          {exp.category} · {exp.city}
                        </p>
                        {matchesPrefs && (
                          <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>Matches your preferences</span>
                          </p>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {/* Price per person */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Price per person
                  </th>
                  {comparedItems.map((exp) => {
                    const isLowest = lowestPrice !== null && exp.price === lowestPrice;
                    return (
                      <td
                        key={exp.id}
                        className="p-4 sm:px-5 border-r last:border-r-0 border-[var(--border-subtle)]"
                      >
                        <div className="font-mono text-base font-bold text-[var(--text-ink)] tabular-nums">
                          {formatINR(exp.price)}
                        </div>
                        {isLowest && (
                          <span className="block text-xs font-semibold text-[var(--positive)] mt-0.5">
                            Cheapest option
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Category & Format */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Category
                  </th>
                  {comparedItems.map((exp) => (
                    <td
                      key={exp.id}
                      className="p-4 sm:px-5 text-[var(--text-ink)] border-r last:border-r-0 border-[var(--border-subtle)]"
                    >
                      <span className="font-medium">{exp.category}</span>
                      <span className="block text-xs text-[var(--text-muted)] mt-0.5">
                        {exp.experienceType}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Rating */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Rating
                  </th>
                  {comparedItems.map((exp) => {
                    const isTop = highestRating !== null && exp.rating === highestRating;
                    return (
                      <td
                        key={exp.id}
                        className="p-4 sm:px-5 border-r last:border-r-0 border-[var(--border-subtle)]"
                      >
                        <div className="inline-flex items-center gap-1 font-semibold text-[var(--text-ink)] tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-current text-[var(--text-ink)]" />
                          <span>{exp.rating.toFixed(1)}</span>
                          <span className="text-xs font-normal text-[var(--text-muted)]">
                            ({exp.reviewCount} reviews)
                          </span>
                        </div>
                        {isTop && (
                          <span className="block text-xs font-semibold text-[var(--positive)] mt-0.5">
                            Best rated
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Location & Distance */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Location
                  </th>
                  {comparedItems.map((exp) => {
                    const isNearest = nearestDistance !== null && exp.distance === nearestDistance;
                    return (
                      <td
                        key={exp.id}
                        className="p-4 sm:px-5 text-[var(--text-ink)] border-r last:border-r-0 border-[var(--border-subtle)]"
                      >
                        <span className="font-medium">
                          {exp.venueName}, {exp.location}
                        </span>
                        <span className="block text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                          {exp.distance} km from central {exp.city}
                          {isNearest ? ' · Closest option' : ''}
                        </span>
                      </td>
                    );
                  })}
                </tr>

                {/* Date & Time */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Date & Time
                  </th>
                  {comparedItems.map((exp) => (
                    <td
                      key={exp.id}
                      className="p-4 sm:px-5 text-[var(--text-ink)] border-r last:border-r-0 border-[var(--border-subtle)]"
                    >
                      <span className="font-medium">{exp.date}</span>
                      <span className="block text-xs text-[var(--text-muted)] mt-0.5">
                        {exp.time}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Duration */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Duration
                  </th>
                  {comparedItems.map((exp) => (
                    <td
                      key={exp.id}
                      className="p-4 sm:px-5 text-[var(--text-ink)] border-r last:border-r-0 border-[var(--border-subtle)]"
                    >
                      {exp.duration}
                    </td>
                  ))}
                </tr>

                {/* Indoor / Outdoor */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Indoor / Outdoor
                  </th>
                  {comparedItems.map((exp) => (
                    <td
                      key={exp.id}
                      className="p-4 sm:px-5 text-[var(--text-ink)] border-r last:border-r-0 border-[var(--border-subtle)]"
                    >
                      {exp.indoorOutdoor}
                    </td>
                  ))}
                </tr>

                {/* Suitable Group Size */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Suitable group size
                  </th>
                  {comparedItems.map((exp) => (
                    <td
                      key={exp.id}
                      className="p-4 sm:px-5 text-[var(--text-ink)] border-r last:border-r-0 border-[var(--border-subtle)]"
                    >
                      <span className="font-medium">{exp.groupSizeLabel}</span>
                      <span className="block text-xs text-[var(--text-muted)] mt-0.5">
                        {exp.suitableFor.join(', ')}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Description */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] align-top sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Description
                  </th>
                  {comparedItems.map((exp) => (
                    <td
                      key={exp.id}
                      className="p-4 sm:px-5 align-top text-xs text-[var(--text-body)] leading-relaxed border-r last:border-r-0 border-[var(--border-subtle)]"
                    >
                      {exp.description}
                    </td>
                  ))}
                </tr>

                {/* Main Highlights */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] align-top sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Highlights
                  </th>
                  {comparedItems.map((exp) => (
                    <td
                      key={exp.id}
                      className="p-4 sm:px-5 align-top border-r last:border-r-0 border-[var(--border-subtle)]"
                    >
                      <ul className="space-y-1.5 text-xs text-[var(--text-body)]">
                        {exp.highlights.slice(0, 4).map((hl) => (
                          <li key={hl} className="flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>

                {/* Cancellation & Rescheduling */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] align-top sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Cancellation policy
                  </th>
                  {comparedItems.map((exp) => {
                    const eligibility = evaluateCancellationEligibility({
                      date: exp.date,
                      time: exp.time,
                      isoDate: exp.isoDate,
                      cancellationPolicy: exp.cancellationPolicy,
                    });
                    return (
                      <td
                        key={exp.id}
                        className="p-4 sm:px-5 align-top text-xs leading-relaxed border-r last:border-r-0 border-[var(--border-subtle)] space-y-1"
                      >
                        <p
                          className={`font-semibold ${
                            eligibility.possible
                              ? 'text-[var(--positive)]'
                              : 'text-[var(--danger)]'
                          }`}
                        >
                          {eligibility.statusLabel}
                        </p>
                        <p className="text-[var(--text-muted)]">{eligibility.detailMessage}</p>
                      </td>
                    );
                  })}
                </tr>

                {/* Decision Row */}
                <tr className="bg-[var(--bg-canvas)]/70">
                  <th
                    scope="row"
                    className="p-4 sm:px-5 bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-muted)] sticky left-0 border-r border-[var(--border-hairline)]"
                  >
                    Take action
                  </th>
                  {comparedItems.map((exp) => {
                    const soldOut = exp.status === 'Sold Out';
                    return (
                      <td
                        key={exp.id}
                        className="p-4 sm:px-5 border-r last:border-r-0 border-[var(--border-subtle)]"
                      >
                        <div className="space-y-2">
                          <button
                            type="button"
                            disabled={soldOut}
                            onClick={() => navigate(`/checkout/${exp.id}?qty=2`)}
                            className="w-full inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <span>{soldOut ? 'Sold out' : 'Select & Book'}</span>
                            {!soldOut && <ArrowRight className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openAddToPlanModal(exp.id)}
                            className="w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] whitespace-nowrap cursor-pointer"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            <span>Add to Group Plan</span>
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick-Add Candidate Picker */}
      <section className="space-y-4 pt-4 border-t border-[var(--border-hairline)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
              {compareIds.length < 3
                ? `Add ${3 - compareIds.length} more ${3 - compareIds.length === 1 ? 'option' : 'options'} to compare`
                : 'Comparison full (3 of 3) — remove one above to swap'}
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Quick picks from your saved list and {selectedCity === 'All' ? 'all cities' : selectedCity}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="text-sm font-medium text-[var(--text-ink)] hover:text-[var(--accent)] self-start sm:self-auto cursor-pointer"
          >
            Browse full catalog
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickAddCandidates.map((exp) => {
            const isSaved = favourites.includes(exp.id);
            const full = compareIds.length >= 3;
            return (
              <div
                key={exp.id}
                className="flex items-center gap-3.5 p-3 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl"
              >
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-[var(--bg-subtle)] shrink-0">
                  <ExperienceImage
                    src={exp.image}
                    alt={exp.title}
                    category={exp.category}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {isSaved ? 'Saved · ' : ''}
                    {exp.category} · {exp.city}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(`/experience/${exp.id}`)}
                    className="font-display text-sm font-semibold text-[var(--text-ink)] hover:text-[var(--accent)] text-left line-clamp-1 cursor-pointer"
                  >
                    {exp.title}
                  </button>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--text-ink)] tabular-nums">
                      {formatINR(exp.price)}
                    </span>
                    <button
                      type="button"
                      disabled={full}
                      onClick={() => toggleCompare(exp.id)}
                      className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-ink)] text-xs font-medium text-[var(--text-ink)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Compare</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
