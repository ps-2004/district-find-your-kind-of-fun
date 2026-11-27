import React from 'react';
import { CalendarPlus, Check, Heart, Scale, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { Experience } from '../types';
import { formatINR } from '../utils/filtering';
import { ExperienceImage } from './ExperienceImage';

interface ExperienceCardProps {
  experience: Experience;
  matchHint?: string;
}

export const ExperienceCard: React.FC<ExperienceCardProps> = ({ experience, matchHint }) => {
  const { navigate } = useRouter();
  const {
    isFavourite,
    toggleFavourite,
    isCompared,
    toggleCompare,
    openAddToPlanModal,
  } = useApp();

  const saved = isFavourite(experience.id);
  const compared = isCompared(experience.id);
  const isSoldOut = experience.status === 'Sold Out';

  return (
    <article className="group flex flex-col bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[var(--text-faint)]">
      {/* Media Area (4:3 editorial ratio) */}
      <div className="relative aspect-[4/3] bg-[var(--bg-subtle)] overflow-hidden">
        <button
          type="button"
          onClick={() => navigate(`/experience/${experience.id}`)}
          className="block w-full h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent)]"
          aria-label={`View details for ${experience.title}`}
        >
          <ExperienceImage
            src={experience.image}
            alt={experience.title}
            category={experience.category}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
              isSoldOut ? 'opacity-70 grayscale-[30%]' : ''
            }`}
          />
        </button>

        {/* Favourite toggle — 44px ergonomic target */}
        <button
          type="button"
          onClick={() => toggleFavourite(experience.id)}
          aria-label={saved ? `Remove ${experience.title} from saved` : `Save ${experience.title}`}
          aria-pressed={saved}
          className={`absolute top-2.5 right-2.5 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center backdrop-blur-md transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
            saved
              ? 'bg-[var(--accent)] text-white'
              : 'bg-white/90 dark:bg-[#1B1A19]/90 text-[#141413] dark:text-[#F5F3EE] hover:bg-white dark:hover:bg-[#1B1A19]'
          }`}
        >
          <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} strokeWidth={2} />
        </button>
      </div>

      {/* Content Area — Clean unboxed metadata, zero pill sandwich */}
      <div className="flex-1 flex flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span className="truncate">
            {experience.category} <span aria-hidden="true">·</span> {experience.location}{' '}
            <span aria-hidden="true">·</span> {experience.distance} km
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[var(--text-ink)] shrink-0 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[var(--text-ink)] text-[var(--text-ink)]" />
            {experience.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/experience/${experience.id}`)}
          className="mt-2 text-left cursor-pointer group/title focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <h3 className="font-display text-lg font-semibold leading-snug text-[var(--text-ink)] group-hover/title:text-[var(--accent)] transition-colors line-clamp-2">
            {experience.title}
          </h3>
        </button>

        <p className="mt-1.5 text-sm text-[var(--text-muted)] line-clamp-2 leading-relaxed">
          {experience.shortTagline}
        </p>

        {isSoldOut ? (
          <p className="mt-2 text-xs font-semibold text-[var(--danger)]">Currently sold out</p>
        ) : matchHint ? (
          <p className="mt-2 text-xs font-medium text-[var(--accent)]">{matchHint}</p>
        ) : null}

        {/* Date, Price & Action Row pinned cleanly to bottom baseline */}
        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
            <span className="text-xs text-[var(--text-muted)] truncate">
              {experience.date} <span aria-hidden="true">·</span> {experience.time}
            </span>
            <span className="font-mono text-base font-semibold text-[var(--text-ink)] tabular-nums shrink-0">
              {formatINR(experience.price)}
            </span>
          </div>

          <div className="pt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleCompare(experience.id)}
              aria-pressed={compared}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                compared
                  ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
              }`}
            >
              {compared ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>In Compare</span>
                </>
              ) : (
                <>
                  <Scale className="w-3.5 h-3.5 shrink-0" />
                  <span>Compare</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => openAddToPlanModal(experience.id)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-ink)] hover:border-[var(--text-ink)] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Add to Plan</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
