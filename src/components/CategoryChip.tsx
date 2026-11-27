import React from 'react';

interface CategoryChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
  count?: number;
}

export const CategoryChip: React.FC<CategoryChipProps> = ({
  label,
  active,
  onClick,
  count,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
        active
          ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
          : 'bg-[var(--bg-surface)] text-[var(--text-body)] border-[var(--border-hairline)] hover:border-[var(--text-ink)] hover:text-[var(--text-ink)]'
      }`}
    >
      <span>{label}</span>
      {typeof count === 'number' && (
        <span
          className={`ml-1.5 text-xs tabular-nums ${
            active ? 'opacity-75' : 'text-[var(--text-faint)]'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
};
