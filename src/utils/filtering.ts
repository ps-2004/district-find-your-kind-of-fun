import { Experience, FilterState, UserProfile } from '../types';

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  city: 'Delhi',
  category: 'All',
  maxPrice: 2500,
  dateBucket: 'all',
  maxDistance: 99,
  experienceType: 'All',
  groupType: 'All',
  sortBy: 'recommended',
};

export function computeRecommendationScore(exp: Experience, profile: UserProfile): number {
  let score = exp.popularity * 0.45 + exp.rating * 8;

  if (exp.city === profile.city) score += 25;
  if (profile.preferredCategories.includes(exp.category)) score += 22;
  if (exp.price <= profile.budgetMax) score += 16;
  else if (exp.price <= profile.budgetMax + 350) score += 6;
  if (exp.suitableFor.includes(profile.preferredGroupType)) score += 14;
  if (exp.studentPopular && profile.age <= 25) score += 8;

  return Math.round(score);
}

export function getMatchReasons(exp: Experience, profile: UserProfile): string[] {
  const reasons: string[] = [];
  if (profile.preferredCategories.includes(exp.category)) {
    reasons.push(`Matches your ${exp.category} interest`);
  }
  if (exp.price <= profile.budgetMax) {
    reasons.push(`Within your ₹${profile.budgetMax} budget`);
  }
  if (exp.suitableFor.includes(profile.preferredGroupType)) {
    reasons.push(`Great for ${profile.preferredGroupType.toLowerCase()}`);
  }
  return reasons.slice(0, 2);
}

export function filterAndSortExperiences(
  experiences: Experience[],
  filters: FilterState,
  profile: UserProfile
): Experience[] {
  const q = filters.query.trim().toLowerCase();

  const filtered = experiences.filter((exp) => {
    if (exp.status === 'Paused') return false;
    if (filters.city !== 'All' && exp.city !== filters.city) return false;
    if (filters.category !== 'All' && exp.category !== filters.category) return false;
    if (exp.price > filters.maxPrice) return false;
    if (filters.dateBucket !== 'all' && exp.dateBucket !== filters.dateBucket) return false;
    if (filters.maxDistance < 99 && exp.distance > filters.maxDistance) return false;
    if (filters.experienceType !== 'All' && exp.experienceType !== filters.experienceType)
      return false;
    if (filters.groupType !== 'All' && !exp.suitableFor.includes(filters.groupType)) return false;

    if (q) {
      const searchable = [
        exp.title,
        exp.shortTagline,
        exp.category,
        exp.location,
        exp.city,
        exp.venueName,
        exp.description,
        ...exp.suitableFor,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'popular':
      sorted.sort((a, b) => b.popularity - a.popularity || b.rating - a.rating);
      break;
    case 'nearest':
      sorted.sort((a, b) => a.distance - b.distance);
      break;
    case 'recommended':
    default:
      sorted.sort(
        (a, b) => computeRecommendationScore(b, profile) - computeRecommendationScore(a, profile)
      );
      break;
  }

  return sorted;
}

export function calculatePriceBreakdown(pricePerTicket: number, ticketCount: number) {
  const subtotal = pricePerTicket * ticketCount;
  const convenienceFee = Math.round(subtotal * 0.08);
  const gstAmount = Math.round(convenienceFee * 0.18);
  const total = subtotal + convenienceFee + gstAmount;
  return {
    subtotal,
    convenienceFee,
    gstAmount,
    total,
  };
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function countActiveFilters(filters: FilterState): number {
  let count = 0;
  if (filters.query.trim()) count += 1;
  if (filters.category !== 'All') count += 1;
  if (filters.maxPrice < 2500) count += 1;
  if (filters.dateBucket !== 'all') count += 1;
  if (filters.maxDistance < 99) count += 1;
  if (filters.experienceType !== 'All') count += 1;
  if (filters.groupType !== 'All') count += 1;
  return count;
}

export function downloadCalendarEvent(params: {
  title: string;
  location: string;
  description: string;
  isoDate: string;
}): void {
  const start = params.isoDate || '20261128T180000';
  const hour = Number(start.slice(9, 11)) || 18;
  const endHour = String(Math.min(23, hour + 2)).padStart(2, '0');
  const end = `${start.slice(0, 9)}${endHour}${start.slice(11)}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DISTRICT Experience Platform//EN',
    'BEGIN:VEVENT',
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${params.title} — DISTRICT`,
    `LOCATION:${params.location}`,
    `DESCRIPTION:${params.description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `district-${params.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface CancellationEligibility {
  possible: boolean;
  statusLabel: 'Cancellation possible' | 'No cancellation';
  cutoffHours: number;
  eventDateTime: Date | null;
  cutoffDateTime: Date | null;
  hoursUntilEvent: number | null;
  detailMessage: string;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function parseTimeString(timeStr: string): { hours: number; minutes: number } | null {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return { hours, minutes };
}

function parseEventDateTime(
  dateStr: string,
  timeStr: string,
  isoDate: string | undefined,
  now: Date
): Date | null {
  const parsedTime = parseTimeString(timeStr);
  const defaultHours = parsedTime?.hours ?? 19;
  const defaultMinutes = parsedTime?.minutes ?? 0;

  const trimmedDate = dateStr.trim();

  // "Today, ..." or "Tonight, ..." always evaluates against the user's real live date
  if (/^(today|tonight)\b/i.test(trimmedDate)) {
    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      defaultHours,
      defaultMinutes,
      0,
      0
    );
  }

  // Match formats like "Sat, 28 Nov" or "28 Nov" or "2 Dec"
  const dayMonthMatch = trimmedDate.match(/(\d{1,2})\s+([A-Za-z]{3})/);
  if (dayMonthMatch) {
    const day = Number(dayMonthMatch[1]);
    const monthKey = dayMonthMatch[2].toLowerCase();
    const month = MONTH_INDEX[monthKey];
    if (month !== undefined) {
      let year = now.getFullYear();
      if (isoDate && /^\d{4}/.test(isoDate)) {
        const isoYear = Number(isoDate.slice(0, 4));
        if (!Number.isNaN(isoYear)) year = isoYear;
      }
      return new Date(year, month, day, defaultHours, defaultMinutes, 0, 0);
    }
  }

  // Match ISO format like "20261128T183000"
  if (isoDate && /^\d{8}T\d{6}$/.test(isoDate)) {
    const year = Number(isoDate.slice(0, 4));
    const month = Number(isoDate.slice(4, 6)) - 1;
    const day = Number(isoDate.slice(6, 8));
    const hours = parsedTime ? parsedTime.hours : Number(isoDate.slice(9, 11));
    const minutes = parsedTime ? parsedTime.minutes : Number(isoDate.slice(11, 13));
    return new Date(year, month, day, hours, minutes, 0, 0);
  }

  // Native fallback
  const fallback = new Date(trimmedDate);
  if (!Number.isNaN(fallback.getTime())) {
    fallback.setHours(defaultHours, defaultMinutes, 0, 0);
    return fallback;
  }

  return null;
}

function formatCutoffTimestamp(date: Date): string {
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function formatDurationHours(hours: number): string {
  const totalMinutes = Math.max(0, Math.round(hours * 60));
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs >= 48) {
    const days = Math.floor(hrs / 24);
    const remHrs = hrs % 24;
    return remHrs > 0 ? `${days}d ${remHrs}h` : `${days}d`;
  }
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

/**
 * Evaluates real-time cancellation eligibility by comparing the current system clock
 * against the event's scheduled date/time and the policy's required notice window.
 */
export function evaluateCancellationEligibility(params: {
  date: string;
  time: string;
  isoDate?: string;
  cancellationPolicy?: string;
  now?: Date;
}): CancellationEligibility {
  const now = params.now ?? new Date();
  const policyText = params.cancellationPolicy ?? 'Free cancellation up to 6 hours prior.';

  // Check if policy explicitly prohibits cancellation
  if (/no cancellation|non-refundable/i.test(policyText)) {
    return {
      possible: false,
      statusLabel: 'No cancellation',
      cutoffHours: 0,
      eventDateTime: null,
      cutoffDateTime: null,
      hoursUntilEvent: null,
      detailMessage: 'This experience does not allow cancellations.',
    };
  }

  const hoursMatch = policyText.match(/(\d+)\s*hours?/i);
  const cutoffHours = hoursMatch ? Number(hoursMatch[1]) : 6;

  const eventDateTime = parseEventDateTime(params.date, params.time, params.isoDate, now);
  if (!eventDateTime) {
    return {
      possible: true,
      statusLabel: 'Cancellation possible',
      cutoffHours,
      eventDateTime: null,
      cutoffDateTime: null,
      hoursUntilEvent: null,
      detailMessage: `Free cancellation up to ${cutoffHours} hours before start.`,
    };
  }

  const diffMs = eventDateTime.getTime() - now.getTime();
  const hoursUntilEvent = diffMs / (1000 * 60 * 60);
  const cutoffDateTime = new Date(eventDateTime.getTime() - cutoffHours * 60 * 60 * 1000);

  if (hoursUntilEvent <= 0) {
    return {
      possible: false,
      statusLabel: 'No cancellation',
      cutoffHours,
      eventDateTime,
      cutoffDateTime,
      hoursUntilEvent,
      detailMessage: 'The scheduled event start time has already passed.',
    };
  }

  if (hoursUntilEvent < cutoffHours) {
    return {
      possible: false,
      statusLabel: 'No cancellation',
      cutoffHours,
      eventDateTime,
      cutoffDateTime,
      hoursUntilEvent,
      detailMessage: `Only ${formatDurationHours(hoursUntilEvent)} left before start — free cancellation closed at ${formatCutoffTimestamp(cutoffDateTime)} (${cutoffHours}h prior).`,
    };
  }

  const windowRemaining = hoursUntilEvent - cutoffHours;
  return {
    possible: true,
    statusLabel: 'Cancellation possible',
    cutoffHours,
    eventDateTime,
    cutoffDateTime,
    hoursUntilEvent,
    detailMessage: `Free cancellation available until ${formatCutoffTimestamp(cutoffDateTime)} (${formatDurationHours(windowRemaining)} remaining).`,
  };
}

