import type { Experience, DateBucket } from '../types';

/**
 * Keeps the catalog's dates "live".
 *
 * The seed data was written with hard-coded labels such as "Tonight, 27 Nov".
 * Instead of editing every record each day, these helpers re-anchor those
 * labels to the user's real current date every time the app runs:
 *
 *  - Listings that were "Today/Tonight" in the seed always land on the real today.
 *  - Every other listing keeps its weekday (Sat stays Sat, Tue stays Tue) and is
 *    moved to the nearest upcoming occurrence of it.
 *  - date, availableDates, isoDate and dateBucket are all regenerated together,
 *    so the "Today" / "This weekend" filters, cards, checkout and cancellation
 *    logic all agree.
 *  - Future dates (e.g. an admin adds "Fri, 4 Dec" next week) are never moved.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function parseTime(t: string): number {
  const m = t.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return 19 * 60;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const pm = m[3].toUpperCase() === 'PM';
  if (pm && h !== 12) h += 12;
  if (!pm && h === 12) h = 0;
  return h * 60 + min;
}

const pad = (n: number) => String(n).padStart(2, '0');

function toIso(d: Date, time: string): string {
  const mins = parseTime(time);
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(Math.floor(mins / 60))}${pad(mins % 60)}00`;
}

function parseLabel(label: string, fallbackYear: number): { date: Date | null; todayWord: string | null } {
  const word = label.trim().match(/^(today|tonight)\b/i);
  const dm = label.match(/(\d{1,2})\s+([A-Za-z]{3})/);
  const monthIdx = dm ? MONTHS.findIndex((m) => m.toLowerCase() === dm[2].toLowerCase()) : -1;
  const date = dm && monthIdx >= 0 ? new Date(fallbackYear, monthIdx, Number(dm[1])) : null;
  return { date, todayWord: word ? (word[1][0].toUpperCase() + word[1].slice(1).toLowerCase()) : null };
}

/** Smallest date >= earliest that has the same weekday as `orig` (shifting in whole weeks). */
function nextSameWeekday(orig: Date, earliest: Date): Date {
  if (orig >= earliest) return orig;
  const weeks = Math.ceil((earliest.getTime() - orig.getTime()) / (7 * DAY_MS));
  let d = addDays(orig, weeks * 7);
  while (d < earliest) d = addDays(d, 7);
  return d;
}

function formatLabel(d: Date, today: Date, prefix: string | null): string {
  const core = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  if (sameDay(d, today)) return `${prefix ?? 'Today'}, ${core}`;
  return `${WEEKDAYS[d.getDay()]}, ${core}`;
}

function bucketFor(d: Date, today: Date): DateBucket {
  if (sameDay(d, today)) return 'today';
  const dow = d.getDay();
  return dow === 0 || dow === 6 ? 'weekend' : 'week';
}

export function withLiveDates(exp: Experience, now: Date = new Date()): Experience {
  const today = startOfDay(now);
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const isoYear = Number((exp.isoDate || '').slice(0, 4)) || now.getFullYear();
  const primary = parseLabel(exp.date, isoYear);
  if (!primary.date) return exp; // unknown format - leave untouched

  const times = [exp.time, ...(exp.availableTimes ?? [])].map(parseTime);
  const lastSlot = Math.max(...times);
  const wasToday = exp.dateBucket === 'today' || !!primary.todayWord;
  const todayPrefix = primary.todayWord ?? 'Tonight';

  // Resolve a single label to a real date
  const resolve = (label: string): { date: Date; prefix: string | null } | null => {
    const p = parseLabel(label, isoYear);
    if (p.todayWord) return { date: today, prefix: p.todayWord };
    if (!p.date) return null;
    let d = nextSameWeekday(p.date, today);
    // Today's slots are all over -> use the next occurrence instead
    if (sameDay(d, today) && lastSlot <= nowMins) d = addDays(d, 7);
    return { date: d, prefix: null };
  };

  // Main date
  let mainDate: Date;
  let mainPrefix: string | null = null;
  if (wasToday) {
    mainDate = today;
    mainPrefix = todayPrefix;
  } else {
    const r = resolve(exp.date)!;
    mainDate = r.date;
    mainPrefix = sameDay(mainDate, today) ? 'Today' : null;
  }

  // Date picker options
  const resolved: { date: Date; prefix: string | null }[] = [{ date: mainDate, prefix: mainPrefix }];
  (exp.availableDates ?? []).forEach((label) => {
    const r = resolve(label);
    if (r) resolved.push(r);
  });
  resolved.sort((a, b) => a.date.getTime() - b.date.getTime());

  const seen = new Set<number>();
  const finalDates: { date: Date; prefix: string | null }[] = [];
  resolved.forEach((r) => {
    let d = r.date;
    const keep = r.prefix;
    // Duplicate (two seed dates collapsed to the same weekday) -> push out a week
    while (seen.has(d.getTime())) d = addDays(d, 7);
    seen.add(d.getTime());
    finalDates.push({ date: d, prefix: sameDay(d, today) ? (keep ?? 'Today') : null });
  });
  finalDates.sort((a, b) => a.date.getTime() - b.date.getTime());

  return {
    ...exp,
    date: formatLabel(mainDate, today, mainPrefix),
    availableDates: finalDates.map((f) => formatLabel(f.date, today, f.prefix)),
    isoDate: toIso(mainDate, exp.time),
    dateBucket: bucketFor(mainDate, today),
  };
}

export function applyLiveDates(list: Experience[], now: Date = new Date()): Experience[] {
  return list.map((e) => withLiveDates(e, now));
}