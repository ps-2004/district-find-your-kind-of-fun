import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { ExperienceCard } from '../components/ExperienceCard';
import { FilterPanel } from '../components/FilterPanel';
import { Modal } from '../components/Modal';
import { SearchBar } from '../components/SearchBar';
import { useApp } from '../context/AppContext';
import { FilterState } from '../types';
import {
  countActiveFilters,
  DEFAULT_FILTERS,
  filterAndSortExperiences,
  formatINR,
  getMatchReasons,
} from '../utils/filtering';

export const SearchResults: React.FC = () => {
  const { experiences, filters, setFilters, resetFilters, profile } = useApp();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [sheetDraft, setSheetDraft] = useState<FilterState>(filters);

  // Sync draft when opening sheet or when filters change externally
  useEffect(() => {
    setSheetDraft(filters);
  }, [filters, mobileFilterOpen]);

  const results = useMemo(
    () => filterAndSortExperiences(experiences, filters, profile),
    [experiences, filters, profile]
  );

  const sheetPreviewCount = useMemo(
    () => filterAndSortExperiences(experiences, sheetDraft, profile).length,
    [experiences, sheetDraft, profile]
  );

  const activeCount = countActiveFilters(filters);

  const activeFilterTags = useMemo(() => {
    const tags: { label: string; onClear: () => void }[] = [];
    if (filters.query.trim()) {
      tags.push({
        label: `Search: "${filters.query.trim()}"`,
        onClear: () => setFilters((f) => ({ ...f, query: '' })),
      });
    }
    if (filters.category !== 'All') {
      tags.push({
        label: filters.category,
        onClear: () => setFilters((f) => ({ ...f, category: 'All' })),
      });
    }
    if (filters.maxPrice < 2500) {
      tags.push({
        label: `Under ${formatINR(filters.maxPrice)}`,
        onClear: () => setFilters((f) => ({ ...f, maxPrice: 2500 })),
      });
    }
    if (filters.dateBucket !== 'all') {
      const dateLabels = { today: 'Today', weekend: 'This weekend', week: 'This week' };
      tags.push({
        label: dateLabels[filters.dateBucket],
        onClear: () => setFilters((f) => ({ ...f, dateBucket: 'all' })),
      });
    }
    if (filters.maxDistance < 99) {
      tags.push({
        label: `Within ${filters.maxDistance} km`,
        onClear: () => setFilters((f) => ({ ...f, maxDistance: 99 })),
      });
    }
    if (filters.experienceType !== 'All') {
      tags.push({
        label: filters.experienceType,
        onClear: () => setFilters((f) => ({ ...f, experienceType: 'All' })),
      });
    }
    if (filters.groupType !== 'All') {
      tags.push({
        label: `With ${filters.groupType}`,
        onClear: () => setFilters((f) => ({ ...f, groupType: 'All' })),
      });
    }
    return tags;
  }, [filters, setFilters]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header + Compact Search Bar */}
      <div className="space-y-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)] tracking-tight">
            Explore experiences
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Filter by budget, date, distance, and group vibe to narrow down your options fast.
          </p>
        </div>
        <SearchBar compact onSearchSubmitted={() => {}} />
      </div>

      {/* Main Content Layout: Desktop Sidebar + Results Grid */}
      <div className="flex flex-col lg:flex-row items-start gap-8">
        {/* Desktop Sticky Filter Sidebar */}
        <aside
          aria-label="Filters"
          className="hidden lg:block w-72 shrink-0 sticky top-24 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5"
        >
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-[var(--border-subtle)]">
            <h2 className="font-display text-base font-semibold text-[var(--text-ink)]">
              Smart filters
            </h2>
            {activeCount > 0 && (
              <span className="text-xs font-medium text-[var(--accent)] tabular-nums">
                {activeCount} active
              </span>
            )}
          </div>
          <FilterPanel
            draft={filters}
            onChange={(next) => setFilters(next)}
            onReset={() => resetFilters(true)}
            resultCount={results.length}
          />
        </aside>

        {/* Results Column */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          {/* Toolbar: Result count + Mobile filter trigger + Sort dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
            <div className="text-sm text-[var(--text-muted)]">
              <span className="font-semibold text-[var(--text-ink)] tabular-nums">
                {results.length}
              </span>{' '}
              {results.length === 1 ? 'experience' : 'experiences'}{' '}
              {filters.city === 'All' ? 'across all cities' : `in ${filters.city}`}
            </div>

            <div className="flex items-center gap-2.5">
              {/* Mobile Filter Sheet Trigger */}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters{activeCount > 0 ? ` (${activeCount})` : ''}</span>
              </button>

              {/* Sort Dropdown */}
              <div className="relative flex items-center">
                <ArrowUpDown className="w-4 h-4 text-[var(--text-muted)] absolute left-3 pointer-events-none" />
                <select
                  aria-label="Sort results"
                  value={filters.sortBy}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      sortBy: e.target.value as FilterState['sortBy'],
                    }))
                  }
                  className="min-h-[42px] pl-9 pr-3 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] cursor-pointer"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="popular">Most Popular</option>
                  <option value="nearest">Nearest First</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active Filter Indicators */}
          {activeFilterTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilterTags.map((tag) => (
                <button
                  key={tag.label}
                  type="button"
                  onClick={tag.onClear}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg bg-[var(--text-ink)] text-[var(--bg-canvas)] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span>{tag.label}</span>
                  <X className="w-3.5 h-3.5 opacity-80" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => resetFilters(true)}
                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)] underline underline-offset-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset all</span>
              </button>
            </div>
          )}

          {/* Results Grid or Empty State */}
          {results.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {results.map((exp) => {
                const reasons = getMatchReasons(exp, profile);
                return (
                  <ExperienceCard
                    key={exp.id}
                    experience={exp}
                    matchHint={
                      filters.sortBy === 'recommended' && reasons.length > 0
                        ? reasons[0]
                        : undefined
                    }
                  />
                );
              })}
            </div>
          ) : (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center max-w-xl mx-auto my-8">
              <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
                No experiences match these filters
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
                Your current combination of budget, date, distance, and category has no matching
                experiences in {filters.city === 'All' ? 'our catalog' : filters.city}.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => resetFilters(true)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
                >
                  Reset filters
                </button>
                {filters.city !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, city: 'All' }))}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer"
                  >
                    Search across all 5 cities
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Filter Dialog */}
      <Modal
        isOpen={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        title="Smart filters"
        subtitle={`${sheetPreviewCount} matching ${sheetPreviewCount === 1 ? 'experience' : 'experiences'}`}
        sheetOnMobile
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setSheetDraft({
                  ...DEFAULT_FILTERS,
                  city: sheetDraft.city,
                })
              }
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-ink)] cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                setFilters(sheetDraft);
                setMobileFilterOpen(false);
              }}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
            >
              Show {sheetPreviewCount} {sheetPreviewCount === 1 ? 'result' : 'results'}
            </button>
          </div>
        }
      >
        <FilterPanel
          draft={sheetDraft}
          onChange={setSheetDraft}
          onReset={() => setSheetDraft({ ...DEFAULT_FILTERS, city: sheetDraft.city })}
          resultCount={sheetPreviewCount}
          isSheet
        />
      </Modal>
    </div>
  );
};
