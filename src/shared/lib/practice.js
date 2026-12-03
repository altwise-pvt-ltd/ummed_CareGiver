import { toLocalDate, today } from '@/shared/lib/format';

// Home program dates. A practice target is "N times per Week | Month | Quarter" (calendar periods:
// weeks run Monday to Sunday). Parents may log today and the 6 days before (home program spec HD3).

export const LOG_WINDOW_DAYS = 6;
export const MAX_WEEKS_BACK = 12;

const parse = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (iso, days) => {
  const d = parse(iso);
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
};

/** Monday of the week that contains `iso`. */
export const weekStart = (iso) => {
  const d = parse(iso);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return toLocalDate(d);
};

/** The seven dates of the week that starts on `monday`. */
export const weekDays = (monday) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

/** First and last day of the Week, Month or Quarter that contains `iso`. */
export function periodRange(iso, period) {
  if (period === 'Week') {
    const start = weekStart(iso);
    return { start, end: addDays(start, 6) };
  }
  const d = parse(iso);
  const firstMonth = period === 'Quarter' ? Math.floor(d.getMonth() / 3) * 3 : d.getMonth();
  const months = period === 'Quarter' ? 3 : 1;
  return {
    start: toLocalDate(new Date(d.getFullYear(), firstMonth, 1)),
    end: toLocalDate(new Date(d.getFullYear(), firstMonth + months, 0)),
  };
}

/** The earliest day a parent may log, counting back from `now` (YYYY-MM-DD). */
export const earliestLogDay = (now = today()) => addDays(now, -LOG_WINDOW_DAYS);

/**
 * Whether a parent may log practice on `iso` (today or up to 6 days back, and not before `from`).
 * Pass the server's `week.today` as `now`: the server checks every log against its own date,
 * so a phone with a wrong clock or time zone must not open or close different days.
 */
export const canLogOn = (iso, from = null, now = today()) =>
  iso <= now && iso >= earliestLogDay(now) && (!from || iso >= from);

const PERIOD_WORD = { Week: 'week', Month: 'month', Quarter: 'quarter' };
export const periodWord = (period) => PERIOD_WORD[period] ?? 'week';

/** "5 times a week", "Once a month". */
export function targetLabel(target) {
  if (!target?.count) return '';
  const times = target.count === 1 ? 'Once' : target.count === 2 ? 'Twice' : `${target.count} times`;
  return `${times} a ${periodWord(target.period)}`;
}
