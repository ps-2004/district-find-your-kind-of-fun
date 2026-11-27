import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  CalendarPlus,
  Check,
  Clock,
  Heart,
  Info,
  Loader2,
  MapPin,
  Scale,
  Sparkles,
  Star,
} from 'lucide-react';
import { ExperienceCard } from '../components/ExperienceCard';
import { ExperienceImage } from '../components/ExperienceImage';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { CATEGORIES, CITIES } from '../data/experiences';
import { AIItineraryStop, Category, City, Experience } from '../types';
import { formatINR } from '../utils/filtering';

interface RecommendAPIResponse {
  source: 'openrouter' | 'local-fallback';
  notice: string | null;
  itinerary: {
    title: string;
    summary: string;
    stops: AIItineraryStop[];
    estimatedCostPerPerson: number;
    totalEstimatedGroupBudget: number;
    travelConsiderations: string[];
    alternativeIds: string[];
  };
}

export const AIPlanner: React.FC = () => {
  const {
    experiences,
    profile,
    isFavourite,
    toggleFavourite,
    isCompared,
    toggleCompare,
    openAddToPlanModal,
    saveAIPlan,
    showToast,
  } = useApp();
  const { navigate } = useRouter();

  const [city, setCity] = useState<City>(profile.city);
  const [dateLabel, setDateLabel] = useState('This Weekend');
  const [budget, setBudget] = useState<number>(Math.max(500, profile.budgetMax || 1000));
  const [groupSize, setGroupSize] = useState<number>(
    profile.preferredGroupType === 'Couple' ? 2 : profile.preferredGroupType === 'Solo' ? 1 : 4
  );
  const [interests, setInterests] = useState<Category[]>(
    profile.preferredCategories.length > 0
      ? profile.preferredCategories.slice(0, 3)
      : ['Adventure', 'Food', 'Comedy']
  );
  const [occasion, setOccasion] = useState('Friends outing');
  const [preferredTime, setPreferredTime] = useState('Full Day');
  const [indoorOutdoor, setIndoorOutdoor] = useState('No preference');

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RecommendAPIResponse | null>(null);
  const [savedCurrentPlan, setSavedCurrentPlan] = useState(false);

  const toggleInterest = (cat: Category) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const buildClientLocalFallback = (): RecommendAPIResponse => {
    const activePool = experiences.filter((e) => e.status !== 'Paused' && e.status !== 'Sold Out');
    const inCity = activePool.filter((e) => e.city === city);
    const pool = inCity.length >= 2 ? inCity : activePool;

    const scored = [...pool].sort((a, b) => {
      const score = (e: Experience) =>
        (interests.includes(e.category) ? 30 : 0) +
        (e.price <= budget ? 20 : 0) +
        (indoorOutdoor !== 'No preference' && e.indoorOutdoor === indoorOutdoor ? 15 : 0) +
        e.rating * 6;
      return score(b) - score(a);
    });

    const chosen = scored.slice(0, 3);
    const slots = ['Morning', 'Afternoon', 'Evening'];
    const stops: AIItineraryStop[] = chosen.map((exp, idx) => ({
      order: idx + 1,
      timeSlot: slots[idx] || 'Evening',
      experienceId: exp.id,
      whyRecommended: `Matches your ${city} preferences (${exp.rating.toFixed(1)}★) and fits neatly at ${formatINR(exp.price)} per person.`,
      suggestedTiming: `${exp.date} at ${exp.time} (${exp.duration})`,
    }));

    const perPerson = chosen.reduce((s, e) => s + e.price, 0);
    return {
      source: 'local-fallback',
      notice:
        'Personalized AI recommendations are temporarily unavailable. Showing curated local recommendations based on your preferences.',
      itinerary: {
        title: `${city} ${dateLabel} Plan${occasion ? ` · ${occasion}` : ''}`,
        summary: `A curated ${stops.length}-stop itinerary in ${city} tailored for ${groupSize} ${groupSize === 1 ? 'guest' : 'guests'}.`,
        stops,
        estimatedCostPerPerson: perPerson,
        totalEstimatedGroupBudget: perPerson * groupSize,
        travelConsiderations: [
          `Allow 20–30 minutes between venues in ${city} during weekend hours.`,
          'All suggested timings are itinerary recommendations—confirm slots when booking.',
        ],
        alternativeIds: scored.slice(3, 6).map((e) => e.id),
      },
    };
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSavedCurrentPlan(false);

    try {
      const response = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city,
          date: dateLabel,
          budget,
          groupSize,
          interests,
          occasion,
          preferredTime,
          indoorOutdoor,
          experiences: experiences.map((exp) => ({
            id: exp.id,
            title: exp.title,
            shortTagline: exp.shortTagline,
            category: exp.category,
            city: exp.city,
            location: exp.location,
            venueName: exp.venueName,
            distance: exp.distance,
            price: exp.price,
            rating: exp.rating,
            date: exp.date,
            time: exp.time,
            duration: exp.duration,
            experienceType: exp.experienceType,
            suitableFor: exp.suitableFor,
            popularity: exp.popularity,
            status: exp.status,
          })),
        }),
      });

      if (!response.ok) {
        setResult(buildClientLocalFallback());
      } else {
        const data = (await response.json()) as RecommendAPIResponse;
        if (!data?.itinerary?.stops?.length) {
          setResult(buildClientLocalFallback());
        } else {
          setResult(data);
        }
      }
    } catch {
      setResult(buildClientLocalFallback());
    } finally {
      setLoading(false);
    }
  };

  const resolvedStops = useMemo(() => {
    if (!result) return [];
    return result.itinerary.stops
      .map((stop) => {
        const exp = experiences.find((e) => e.id === stop.experienceId);
        return exp ? { stop, exp } : null;
      })
      .filter((item): item is { stop: AIItineraryStop; exp: Experience } => Boolean(item));
  }, [result, experiences]);

  const alternativeExperiences = useMemo(() => {
    if (!result) return [];
    return result.itinerary.alternativeIds
      .map((id) => experiences.find((e) => e.id === id))
      .filter((e): e is Experience => Boolean(e));
  }, [result, experiences]);

  const handleSaveItinerary = () => {
    if (!result || savedCurrentPlan) return;
    saveAIPlan({
      title: result.itinerary.title,
      summary: result.itinerary.summary,
      city,
      date: dateLabel,
      budgetPerPerson: budget,
      groupSize,
      occasion,
      estimatedCostPerPerson: result.itinerary.estimatedCostPerPerson,
      totalEstimatedGroupBudget: result.itinerary.totalEstimatedGroupBudget,
      stops: result.itinerary.stops,
      travelConsiderations: result.itinerary.travelConsiderations,
      alternativeIds: result.itinerary.alternativeIds,
      source: result.source,
    });
    setSavedCurrentPlan(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
      {/* Header */}
      <div className="max-w-2xl">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Weekend Planner</span>
        </p>
        <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-[var(--text-ink)] tracking-tight [text-wrap:balance]">
          Turn your weekend criteria into a ready-to-book itinerary.
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
          Tell us your city, group size, budget, and interests. We assemble an ordered schedule
          strictly from curated DISTRICT listings—with clear cost estimates and alternatives.
        </p>
      </div>

      {/* Main Split: Preference Form Left + Generated Itinerary Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Card */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-5 lg:sticky lg:top-24"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="ai-city"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                City
              </label>
              <select
                id="ai-city"
                value={city}
                onChange={(e) => setCity(e.target.value as City)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] cursor-pointer"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-date"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Date or weekend
              </label>
              <select
                id="ai-date"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] cursor-pointer"
              >
                <option value="Today">Today</option>
                <option value="This Weekend">This Weekend</option>
                <option value="Saturday">Saturday</option>
                <option value="Sunday">Sunday</option>
                <option value="Next Week">Next Week</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="ai-budget"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Budget per person (₹)
              </label>
              <input
                id="ai-budget"
                type="number"
                min={300}
                max={10000}
                step={50}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value) || 500)}
                className="w-full min-h-[42px] px-3 py-2 font-mono text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
              />
            </div>

            <div>
              <label
                htmlFor="ai-group"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Number of people
              </label>
              <input
                id="ai-group"
                type="number"
                min={1}
                max={20}
                value={groupSize}
                onChange={(e) => setGroupSize(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                className="w-full min-h-[42px] px-3 py-2 font-mono text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[var(--text-ink)] mb-2">
              Interests & categories
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const selected = interests.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleInterest(cat)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-body)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="ai-occasion"
              className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
            >
              Occasion <span className="font-normal text-[var(--text-faint)]">(optional)</span>
            </label>
            <input
              id="ai-occasion"
              type="text"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              placeholder="e.g., Friends outing, Date evening, Birthday"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="ai-time"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Preferred time
              </label>
              <select
                id="ai-time"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] cursor-pointer"
              >
                <option value="Full Day">Full Day</option>
                <option value="Morning">Morning</option>
                <option value="Afternoon">Afternoon</option>
                <option value="Evening">Evening</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-setting"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Indoor / Outdoor
              </label>
              <select
                id="ai-setting"
                value={indoorOutdoor}
                onChange={(e) => setIndoorOutdoor(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] cursor-pointer"
              >
                <option value="No preference">No preference</option>
                <option value="Outdoor">Outdoor</option>
                <option value="Indoor">Indoor</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors disabled:opacity-70 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Building your itinerary...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Create my plan</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Results Workspace */}
        <div className="lg:col-span-7 space-y-6">
          {!result && !loading && (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 sm:p-10 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-[var(--accent)] mx-auto" strokeWidth={1.6} />
              <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
                Your suggested weekend itinerary will appear here
              </h2>
              <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
                Adjust your city, group size, budget, and interests on the left, then click{' '}
                <span className="font-semibold text-[var(--text-ink)]">Create my plan</span> to
                generate an ordered schedule with cost estimates and backup picks.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 space-y-4">
              <div className="h-6 w-2/3 rounded bg-[var(--bg-subtle)] animate-pulse" />
              <div className="h-4 w-full rounded bg-[var(--bg-subtle)] animate-pulse" />
              <div className="h-36 w-full rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
              <div className="h-36 w-full rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
            </div>
          )}

          {result && !loading && (
            <div className="space-y-6">
              {/* Subtle Fallback Notice if local algorithm was used */}
              {result.notice && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                  <Info className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span>{result.notice}</span>
                </div>
              )}

              {/* Plan Overview Header */}
              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-muted)]">
                      Suggested itinerary · {city} · {dateLabel}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-[var(--text-ink)]">
                      {result.itinerary.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">
                      {result.itinerary.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveItinerary}
                    disabled={savedCurrentPlan}
                    className={`self-start inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      savedCurrentPlan
                        ? 'bg-[var(--positive)]/15 text-[var(--positive)] cursor-default'
                        : 'bg-[var(--text-ink)] text-[var(--bg-canvas)] hover:opacity-90'
                    }`}
                  >
                    {savedCurrentPlan ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Saved to My Plans</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-4 h-4" />
                        <span>Save to My Plans</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Cost & Group Summary Strip */}
                <dl className="grid grid-cols-3 gap-4 pt-4 border-t border-[var(--border-subtle)] text-sm">
                  <div>
                    <dt className="text-xs text-[var(--text-faint)]">Est. per person</dt>
                    <dd className="mt-0.5 font-mono text-lg font-bold text-[var(--text-ink)] tabular-nums">
                      {formatINR(result.itinerary.estimatedCostPerPerson)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-faint)]">
                      Est. group ({groupSize})
                    </dt>
                    <dd className="mt-0.5 font-mono text-lg font-bold text-[var(--text-ink)] tabular-nums">
                      {formatINR(result.itinerary.totalEstimatedGroupBudget)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-faint)]">Activities</dt>
                    <dd className="mt-0.5 font-mono text-lg font-bold text-[var(--text-ink)] tabular-nums">
                      {resolvedStops.length} stops
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Ordered Schedule Cards */}
              <div className="space-y-4">
                <h3 className="font-display text-lg font-bold text-[var(--text-ink)]">
                  Suggested order of activities
                </h3>
                {resolvedStops.map(({ stop, exp }) => {
                  const saved = isFavourite(exp.id);
                  const compared = isCompared(exp.id);
                  return (
                    <article
                      key={exp.id}
                      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden flex flex-col sm:flex-row"
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/experience/${exp.id}`)}
                        className="sm:w-52 aspect-[16/10] sm:aspect-auto bg-[var(--bg-subtle)] shrink-0 cursor-pointer"
                      >
                        <ExperienceImage
                          src={exp.image}
                          alt={exp.title}
                          category={exp.category}
                          className="w-full h-full object-cover"
                        />
                      </button>

                      <div className="flex-1 p-5 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                            <span className="font-semibold text-[var(--accent)]">
                              0{stop.order}. {stop.timeSlot}
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-[var(--text-ink)] tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-[var(--text-ink)] text-[var(--text-ink)]" />
                              {exp.rating.toFixed(1)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => navigate(`/experience/${exp.id}`)}
                            className="mt-1 font-display text-lg font-bold text-[var(--text-ink)] hover:text-[var(--accent)] text-left cursor-pointer"
                          >
                            {exp.title}
                          </button>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              {exp.location}, {exp.city}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {stop.suggestedTiming}
                            </span>
                            <span className="font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                              {formatINR(exp.price)}/person
                            </span>
                          </div>

                          <p className="mt-2.5 text-sm text-[var(--text-body)] leading-relaxed">
                            {stop.whyRecommended}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/experience/${exp.id}`)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            View experience
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFavourite(exp.id)}
                            className={`inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                              saved
                                ? 'bg-[var(--accent)]/12 border-[var(--accent)] text-[var(--accent)]'
                                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--text-ink)]'
                            }`}
                          >
                            <Heart className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} />
                            <span>{saved ? 'Saved' : 'Save'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(exp.id)}
                            className={`inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                              compared
                                ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--text-ink)]'
                            }`}
                          >
                            <Scale className="w-3.5 h-3.5" />
                            <span>{compared ? 'In Shortlist' : 'Shortlist'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAddToPlanModal(exp.id)}
                            className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer whitespace-nowrap"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            <span>Add to plan</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Travel & Planning Considerations */}
              {result.itinerary.travelConsiderations.length > 0 && (
                <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-2.5">
                  <h3 className="font-display text-base font-bold text-[var(--text-ink)]">
                    Travel & planning notes
                  </h3>
                  <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                    {result.itinerary.travelConsiderations.map((note) => (
                      <li key={note} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-[var(--text-faint)] pt-1">
                    Note: Generated itineraries are suggestions based on curated local listings.
                    Confirm final schedule slots on each experience page before booking.
                  </p>
                </div>
              )}

              {/* Alternative Options */}
              {alternativeExperiences.length > 0 && (
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-[var(--text-ink)]">
                      Alternative options to swap in
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        showToast('Opening full catalog');
                        navigate('/explore');
                      }}
                      className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      Explore more
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {alternativeExperiences.map((alt) => (
                      <ExperienceCard key={alt.id} experience={alt} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
