import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Scale, SlidersHorizontal, Sparkles } from 'lucide-react';
import { CategoryChip } from '../components/CategoryChip';
import { ExperienceCard } from '../components/ExperienceCard';
import { ExperienceImage } from '../components/ExperienceImage';
import { SearchBar } from '../components/SearchBar';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { CATEGORIES } from '../data/experiences';
import { Category } from '../types';
import { computeRecommendationScore, formatINR, getMatchReasons } from '../utils/filtering';

type DiscoveryMode =
  | 'recommended'
  | 'weekend'
  | 'today'
  | 'near'
  | 'trending'
  | 'students';

export const Home: React.FC = () => {
  const {
    experiences,
    profile,
    selectedCity,
    setFilters,
    isCompared,
    toggleCompare,
    recentlyViewedIds,
    compareIds,
  } = useApp();
  const { navigate } = useRouter();

  const [discoveryMode, setDiscoveryMode] = useState<DiscoveryMode>('recommended');
  const [activeCategory, setActiveCategory] = useState<Category | 'All'>('All');

  // Exclude paused catalog items from user-facing discovery
  const activeExperiences = useMemo(
    () => experiences.filter((exp) => exp.status !== 'Paused'),
    [experiences]
  );

  // Experiences scoped to selected city (or all cities)
  const cityExperiences = useMemo(() => {
    if (selectedCity === 'All') return activeExperiences;
    return activeExperiences.filter((exp) => exp.city === selectedCity);
  }, [activeExperiences, selectedCity]);

  // Hero spotlight: highest-scored available experience in the selected city
  const heroExperience = useMemo(() => {
    const availableInCity = cityExperiences.filter((e) => e.status === 'Available');
    const pool =
      availableInCity.length > 0
        ? availableInCity
        : cityExperiences.length > 0
          ? cityExperiences
          : activeExperiences;
    return [...pool].sort(
      (a, b) => computeRecommendationScore(b, profile) - computeRecommendationScore(a, profile)
    )[0];
  }, [cityExperiences, activeExperiences, profile]);

  // Dynamic mood/discovery grid items
  const moodExperiences = useMemo(() => {
    let list = [...cityExperiences];

    if (activeCategory !== 'All') {
      list = list.filter((exp) => exp.category === activeCategory);
    }

    switch (discoveryMode) {
      case 'today':
        list = list.filter((exp) => exp.dateBucket === 'today');
        break;
      case 'weekend':
        list = list.filter((exp) => exp.dateBucket === 'weekend');
        break;
      case 'near':
        list.sort((a, b) => a.distance - b.distance);
        break;
      case 'trending':
        list = list.filter((exp) => exp.trending);
        list.sort((a, b) => b.popularity - a.popularity);
        break;
      case 'students':
        list = list.filter((exp) => exp.studentPopular || exp.price <= 850);
        list.sort((a, b) => a.price - b.price);
        break;
      case 'recommended':
      default:
        list.sort(
          (a, b) => computeRecommendationScore(b, profile) - computeRecommendationScore(a, profile)
        );
        break;
    }

    return list.slice(0, 6);
  }, [cityExperiences, activeCategory, discoveryMode, profile]);

  // Curated "Popular with students" showcase
  const studentPicks = useMemo(() => {
    const inCity = cityExperiences.filter((e) => e.studentPopular);
    const pool = inCity.length >= 3 ? inCity : activeExperiences.filter((e) => e.studentPopular);
    return [...pool].sort((a, b) => a.price - b.price).slice(0, 3);
  }, [cityExperiences, activeExperiences]);

  // Recently viewed items
  const recentlyViewed = useMemo(() => {
    return recentlyViewedIds
      .map((id) => activeExperiences.find((e) => e.id === id))
      .filter((e): e is NonNullable<typeof e> => Boolean(e))
      .slice(0, 3);
  }, [recentlyViewedIds, activeExperiences]);

  const discoveryTabs: { id: DiscoveryMode; label: string }[] = [
    { id: 'recommended', label: 'Recommended for you' },
    { id: 'weekend', label: 'This weekend' },
    { id: 'today', label: 'Today' },
    { id: 'near', label: 'Near me' },
    { id: 'trending', label: 'Trending' },
    { id: 'students', label: 'Popular with students' },
  ];

  const handleOpenExploreWithPreset = () => {
    setFilters((prev) => ({
      ...prev,
      category: activeCategory,
      dateBucket:
        discoveryMode === 'today'
          ? 'today'
          : discoveryMode === 'weekend'
            ? 'weekend'
            : 'all',
      sortBy:
        discoveryMode === 'near'
          ? 'nearest'
          : discoveryMode === 'trending'
            ? 'popular'
            : 'recommended',
    }));
    navigate('/explore');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-12">
      {/* Editorial Intro + Smart Discovery Bar */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {selectedCity === 'All' ? 'All 5 cities' : selectedCity}{' '}
              <span aria-hidden="true">·</span> Find your kind of fun
            </p>
            <h1 className="mt-1.5 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[var(--text-ink)] leading-[1.1] [text-wrap:balance]">
              Less scrolling, better plans.
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={() => navigate('/planner')}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--text-ink)] text-sm font-medium text-[var(--text-ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <span>AI Weekend Planner</span>
            </button>

            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('/compare')}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--text-ink)] text-sm font-medium text-[var(--text-ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Scale className="w-4 h-4 text-[var(--accent)]" />
                <span>Compare ({compareIds.length}/3)</span>
                <ArrowRight className="w-4 h-4 text-[var(--text-muted)]" />
              </button>
            )}
          </div>
        </div>

        <SearchBar />
      </section>

      {/* Flagship Hero Spotlight — Split Editorial Frame */}
      {heroExperience && (
        <section aria-label="Featured local experience">
          <div className="grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden items-stretch">
            <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[380px] bg-[#141413]">
              <ExperienceImage
                src={heroExperience.image}
                alt={heroExperience.title}
                category={heroExperience.category}
                className="w-full h-full object-cover lg:h-full"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent lg:hidden"
              />
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Top pick in {heroExperience.city} <span aria-hidden="true">·</span>{' '}
                  {heroExperience.category} <span aria-hidden="true">·</span>{' '}
                  {heroExperience.date}
                </p>
                <h2 className="mt-2.5 font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)] leading-tight [text-wrap:balance]">
                  {heroExperience.title}
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
                  {heroExperience.shortTagline}
                </p>

                <dl className="mt-5 pt-5 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-[var(--text-faint)]">Price</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                      {formatINR(heroExperience.price)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-faint)]">Area</dt>
                    <dd className="mt-0.5 font-medium text-[var(--text-ink)] truncate">
                      {heroExperience.location}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-faint)]">Best for</dt>
                    <dd className="mt-0.5 font-medium text-[var(--text-ink)] truncate">
                      {heroExperience.suitableFor.slice(0, 2).join(', ')}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/experience/${heroExperience.id}`)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>View experience</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(heroExperience.id)}
                  className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isCompared(heroExperience.id)
                      ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
                  }`}
                >
                  {isCompared(heroExperience.id) ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>In Compare</span>
                    </>
                  ) : (
                    <>
                      <Scale className="w-4 h-4" />
                      <span>Compare</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section: What are you in the mood for? */}
      <section aria-labelledby="mood-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2
              id="mood-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)] tracking-tight"
            >
              What are you in the mood for?
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Tailored for {profile.name.split(' ')[0]}’s preferences (under{' '}
              <span className="font-mono tabular-nums">{formatINR(profile.budgetMax)}</span> ·{' '}
              {profile.preferredGroupType})
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenExploreWithPreset}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-ink)] hover:text-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Open full filters</span>
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Discovery Mode Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Discovery shortcuts"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {discoveryTabs.map((tab) => {
            const active = discoveryMode === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setDiscoveryMode(tab.id)}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-body)] hover:text-[var(--text-ink)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Category Filter Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <CategoryChip
            label="All categories"
            active={activeCategory === 'All'}
            onClick={() => setActiveCategory('All')}
          />
          {CATEGORIES.map((cat) => (
            <CategoryChip
              key={cat}
              label={cat}
              active={activeCategory === cat}
              onClick={() => setActiveCategory(cat)}
            />
          ))}
        </div>

        {/* Results Grid */}
        {moodExperiences.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {moodExperiences.map((exp) => {
              const reasons = getMatchReasons(exp, profile);
              return (
                <ExperienceCard
                  key={exp.id}
                  experience={exp}
                  matchHint={
                    discoveryMode === 'recommended' && reasons.length > 0
                      ? reasons.join(' · ')
                      : undefined
                  }
                />
              );
            })}
          </div>
        ) : (
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center">
            <p className="font-display text-lg font-semibold text-[var(--text-ink)]">
              No matching {activeCategory !== 'All' ? activeCategory.toLowerCase() : ''} experiences
              in {selectedCity} for this view
            </p>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Try switching to another category, or explore all 5 cities in the full catalog.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setDiscoveryMode('recommended');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--text-ink)] text-[var(--bg-canvas)] text-sm font-medium cursor-pointer"
              >
                Reset quick filters
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilters((prev) => ({ ...prev, city: 'All', category: activeCategory }));
                  navigate('/explore');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer"
              >
                Browse across all cities
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Section: Popular with students (Budget-friendly social picks) */}
      <section
        aria-labelledby="students-heading"
        className="space-y-5 pt-4 border-t border-[var(--border-hairline)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2
              id="students-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)] tracking-tight"
            >
              Popular with students
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Easy-on-the-wallet outings designed for friend groups and quick weekend decisions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFilters((prev) => ({ ...prev, maxPrice: 800, sortBy: 'price-asc' }));
              navigate('/explore');
            }}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-ink)] hover:text-[var(--accent)] whitespace-nowrap cursor-pointer"
          >
            <span>See all under ₹800</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {studentPicks.map((exp) => (
            <ExperienceCard key={exp.id} experience={exp} />
          ))}
        </div>
      </section>

      {/* Section: Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section
          aria-labelledby="recent-heading"
          className="space-y-5 pt-4 border-t border-[var(--border-hairline)]"
        >
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2
                id="recent-heading"
                className="font-display text-xl sm:text-2xl font-bold text-[var(--text-ink)] tracking-tight"
              >
                Recently viewed
              </h2>
              <p className="mt-0.5 text-sm text-[var(--text-muted)]">
                Pick up right where you left off.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/activity')}
              className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] whitespace-nowrap cursor-pointer"
            >
              View activity
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentlyViewed.map((exp) => (
              <ExperienceCard key={exp.id} experience={exp} />
            ))}
          </div>
        </section>
      )}

      {/* Decision-Aid & AI Weekend Planner Callout */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
            <Sparkles className="w-4 h-4" />
            <span>Built to cut weekend indecision</span>
          </div>
          <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
            Want a ready-made itinerary, or stuck picking between options?
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">
            Generate a structured day plan with our AI Weekend Planner, compare up to three
            experiences side by side, or vote on picks with friends in Group Plans.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/planner')}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Weekend Planner</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/compare')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--text-ink)] hover:opacity-90 text-[var(--bg-canvas)] text-sm font-semibold transition-opacity whitespace-nowrap cursor-pointer"
          >
            Compare ({compareIds.length}/3)
          </button>
          <button
            type="button"
            onClick={() => navigate('/plans')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[var(--border-hairline)] hover:border-[var(--text-ink)] bg-[var(--bg-surface)] text-[var(--text-ink)] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            Group Plans
          </button>
        </div>
      </section>
    </div>
  );
};
