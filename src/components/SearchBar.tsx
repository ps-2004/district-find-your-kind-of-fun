import React, { useMemo, useRef, useState } from 'react';
import { Calendar, IndianRupee, MapPin, Search } from 'lucide-react';
import { CITIES } from '../data/experiences';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { City, DateBucket } from '../types';
import { formatINR } from '../utils/filtering';

interface SearchBarProps {
  compact?: boolean;
  onSearchSubmitted?: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({ compact = false, onSearchSubmitted }) => {
  const { experiences, filters, setFilters, setSelectedCity } = useApp();
  const { navigate } = useRouter();
  const [localQuery, setLocalQuery] = useState(filters.query);
  const [focused, setFocused] = useState(false);
  const blurTimeout = useRef<number | null>(null);

  const suggestions = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    if (!q) return [];
    return experiences
      .filter((exp) => {
        if (exp.status === 'Paused') return false;
        return (
          exp.title.toLowerCase().includes(q) ||
          exp.category.toLowerCase().includes(q) ||
          exp.location.toLowerCase().includes(q) ||
          exp.city.toLowerCase().includes(q)
        );
      })
      .slice(0, 5);
  }, [experiences, localQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFocused(false);
    setFilters((prev) => ({ ...prev, query: localQuery }));
    if (onSearchSubmitted) {
      onSearchSubmitted();
    } else {
      navigate('/explore');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl shadow-[0_2px_12px_rgba(20,20,19,0.04)] ${
        compact ? 'p-2.5' : 'p-3 sm:p-4'
      }`}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
        {/* Search Input with Live Suggestions */}
        <div className="md:col-span-5 relative flex items-center">
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 pointer-events-none"
            strokeWidth={2}
          />
          <input
            type="text"
            value={localQuery}
            onFocus={() => {
              if (blurTimeout.current) window.clearTimeout(blurTimeout.current);
              setFocused(true);
            }}
            onBlur={() => {
              blurTimeout.current = window.setTimeout(() => setFocused(false), 160);
            }}
            onChange={(e) => {
              setLocalQuery(e.target.value);
              if (compact) {
                setFilters((prev) => ({ ...prev, query: e.target.value }));
              }
            }}
            placeholder="What do you feel like doing?"
            aria-label="Search experiences"
            autoComplete="off"
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)] focus:bg-[var(--bg-surface)] transition-colors"
          />

          {focused && suggestions.length > 0 && (
            <div
              role="listbox"
              aria-label="Search suggestions"
              className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl shadow-lg overflow-hidden divide-y divide-[var(--border-subtle)]"
            >
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setFocused(false);
                    navigate(`/experience/${item.id}`);
                  }}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-[var(--bg-subtle)] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-ink)] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {item.category} · {item.location}, {item.city}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[var(--text-ink)] tabular-nums shrink-0">
                    {formatINR(item.price)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* City Selector */}
        <div className="md:col-span-2 relative flex items-center">
          <MapPin
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3 pointer-events-none"
            strokeWidth={1.9}
          />
          <select
            aria-label="Select city"
            value={filters.city}
            onChange={(e) => setSelectedCity(e.target.value as City | 'All')}
            className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] focus:bg-[var(--bg-surface)] cursor-pointer"
          >
            <option value="All">All Cities</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        {/* Date Selector */}
        <div className="md:col-span-2 relative flex items-center">
          <Calendar
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3 pointer-events-none"
            strokeWidth={1.9}
          />
          <select
            aria-label="Select date"
            value={filters.dateBucket}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                dateBucket: e.target.value as DateBucket | 'all',
              }))
            }
            className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] focus:bg-[var(--bg-surface)] cursor-pointer"
          >
            <option value="all">Any Date</option>
            <option value="today">Today</option>
            <option value="weekend">This Weekend</option>
            <option value="week">This Week</option>
          </select>
        </div>

        {/* Budget Filter */}
        <div className="md:col-span-2 relative flex items-center">
          <IndianRupee
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3 pointer-events-none"
            strokeWidth={1.9}
          />
          <select
            aria-label="Select maximum budget"
            value={filters.maxPrice}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, maxPrice: Number(e.target.value) }))
            }
            className="w-full min-h-[44px] pl-8 pr-2.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] focus:bg-[var(--bg-surface)] cursor-pointer"
          >
            <option value={2500}>Any Budget</option>
            <option value={500}>Under ₹500</option>
            <option value={800}>Under ₹800</option>
            <option value={1200}>Under ₹1,200</option>
          </select>
        </div>

        {/* Submit CTA */}
        <div className="md:col-span-1">
          <button
            type="submit"
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Find
          </button>
        </div>
      </div>
    </form>
  );
};
