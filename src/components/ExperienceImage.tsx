import React, { useState } from 'react';
import { Compass } from 'lucide-react';
import { Category } from '../types';

interface ExperienceImageProps {
  src: string;
  alt: string;
  category?: Category;
  className?: string;
}

const FALLBACK_TONES: Record<string, string> = {
  Comedy: 'from-[#2A2522] to-[#4A3B31]',
  Music: 'from-[#1F242B] to-[#3A322B]',
  Nightlife: 'from-[#1E222B] to-[#3B2E34]',
  Food: 'from-[#3A3128] to-[#5E4A3A]',
  Workshops: 'from-[#3D3129] to-[#6B503E]',
  Sports: 'from-[#23322D] to-[#3E4F46]',
  Adventure: 'from-[#1F2F33] to-[#3B524E]',
  Movies: 'from-[#1C1F2A] to-[#35394A]',
  'Art and culture': 'from-[#33302B] to-[#595248]',
  'Date ideas': 'from-[#332624] to-[#573B35]',
};

export const ExperienceImage: React.FC<ExperienceImageProps> = ({
  src,
  alt,
  category,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    const tone = (category && FALLBACK_TONES[category]) || 'from-[#262522] to-[#47433D]';
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${tone} text-[#FAF9F6]/85 p-4 select-none ${className}`}
      >
        <Compass className="w-7 h-7 mb-2 opacity-75" strokeWidth={1.5} />
        <span className="text-xs font-medium tracking-wide text-center line-clamp-2 max-w-[180px]">
          {category ?? 'Experience'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
