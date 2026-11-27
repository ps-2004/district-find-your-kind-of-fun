import React from 'react';
import { RotateCcw } from 'lucide-react';
import { CATEGORIES, CITIES, EXPERIENCE_TYPES, GROUP_TYPES } from '../data/experiences';
import { City, DateBucket, FilterState } from '../types';
import { formatINR } from '../utils/filtering';

interface FilterPanelProps {
  draft: FilterState;
  onChange: (next: FilterState) => void;
  onApply?: () => void;
  onReset: () => void;
  resultCount: number;
  isSheet?: boolean;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  draft,
  onChange,
  onApply,
  onReset,
  resultCount,
  isSheet = false,
}) => {
  const update = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    onChange({ ...draft, [key]: value });
  };

  const toggleBtnClass = (active: boolean) =>
    active
      ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
      : 'bg-[var(--bg-surface)] text-[var(--text-body)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]';

  return (
    <div className="space-y-6">
      {/* City */}
      <div>
        <label htmlFor="filter-city" className="block text-xs font-semibold text-[var(--text-ink)] mb-2">
          City
        </label>
        <select
          id="filter-city"
          value={draft.city}
          onChange={(e) => update('city', e.target.value as City | 'All')}
          className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
        >
          <option value="All">All Cities (5)</option>
          {CITIES.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="filter-price" className="text-xs font-semibold text-[var(--text-ink)]">
            Maximum price
          </label>
          <span className="font-mono text-xs font-medium text-[var(--text-ink)] tabular-nums">
            {draft.maxPrice >= 2500 ? 'Any price' : `Up to ${formatINR(draft.maxPrice)}`}
          </span>
        </div>
        <input
          id="filter-price"
          type="range"
          min={300}
          max={2500}
          step={50}
          value={draft.maxPrice}
          onChange={(e) => update('maxPrice', Number(e.target.value))}
          className="w-full accent-[var(--accent)] cursor-pointer"
        />
        <div className="grid grid-cols-3 gap-1.5 mt-2.5">
          {[
            { label: '≤ ₹500', value: 500 },
            { label: '≤ ₹1,000', value: 1000 },
            { label: 'Any', value: 2500 },
          ].map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => update('maxPrice', preset.value)}
              className={`min-h-[36px] px-2 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${toggleBtnClass(
                draft.maxPrice === preset.value
              )}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Date */}
      <div>
        <span className="block text-xs font-semibold text-[var(--text-ink)] mb-2">When</span>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { label: 'Any date', value: 'all' },
              { label: 'Today', value: 'today' },
              { label: 'This weekend', value: 'weekend' },
              { label: 'This week', value: 'week' },
            ] as { label: string; value: DateBucket | 'all' }[]
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => update('dateBucket', opt.value)}
              className={`min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer whitespace-nowrap ${toggleBtnClass(
                draft.dateBucket === opt.value
              )}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Going With */}
      <div>
        <span className="block text-xs font-semibold text-[var(--text-ink)] mb-2">Going with</span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => update('groupType', 'All')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${toggleBtnClass(
              draft.groupType === 'All'
            )}`}
          >
            Anyone
          </button>
          {GROUP_TYPES.map((gt) => (
            <button
              key={gt}
              type="button"
              onClick={() => update('groupType', gt)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${toggleBtnClass(
                draft.groupType === gt
              )}`}
            >
              {gt}
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div>
        <label htmlFor="filter-category" className="block text-xs font-semibold text-[var(--text-ink)] mb-2">
          Category
        </label>
        <select
          id="filter-category"
          value={draft.category}
          onChange={(e) => update('category', e.target.value as FilterState['category'])}
          className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Distance */}
      <div>
        <span className="block text-xs font-semibold text-[var(--text-ink)] mb-2">Distance</span>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { label: 'Any distance', value: 99 },
            { label: 'Under 3 km', value: 3 },
            { label: 'Under 5 km', value: 5 },
            { label: 'Under 8 km', value: 8 },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => update('maxDistance', opt.value)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer whitespace-nowrap ${toggleBtnClass(
                draft.maxDistance === opt.value
              )}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Experience Type */}
      <div>
        <span className="block text-xs font-semibold text-[var(--text-ink)] mb-2">Experience format</span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => update('experienceType', 'All')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${toggleBtnClass(
              draft.experienceType === 'All'
            )}`}
          >
            All formats
          </button>
          {EXPERIENCE_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => update('experienceType', type)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${toggleBtnClass(
                draft.experienceType === type
              )}`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {!isSheet && (
        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2">
          {onApply && (
            <button
              type="button"
              onClick={onApply}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Apply filters ({resultCount})
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset filters</span>
          </button>
        </div>
      )}
    </div>
  );
};
