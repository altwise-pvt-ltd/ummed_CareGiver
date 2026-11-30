import { toLocalDate, today } from '@/shared/lib/format';

// Date labels for parents. Inputs are local YYYY-MM-DD dates and HH:mm times.
const at = (iso, time = '00:00') => new Date(`${iso}T${time}`);

// Local calendar day (YYYY-MM-DD) of an API timestamp. Timestamps come in UTC ("…Z"), so taking
// the first 10 characters would give the UTC day: wrong in India from midnight to 5:30 AM.
export const localDay = (isoDateTime) => toLocalDate(new Date(isoDateTime));
const fmt = (iso, options) => at(iso).toLocaleDateString('en-IN', options);

export const daysFromToday = (iso) => Math.round((at(iso) - at(today())) / 86_400_000);
export const isThisMonth = (iso) => iso.slice(0, 7) === today().slice(0, 7);

export const dayOfMonth = (iso) => iso.slice(8, 10); // "06"
export const monthAbbr = (iso) => fmt(iso, { month: 'short' }).toUpperCase(); // "NOV"
export const shortDate = (iso) => fmt(iso, { day: 'numeric', month: 'short' }); // "12 Nov"
export const dayDate = (iso) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' }); // "Sun, 15 Nov"
export const longDate = (iso) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); // "Wed, 20 Jan 2027"
export const currentMonthName = () => new Date().toLocaleDateString('en-IN', { month: 'long' });

// "10:30" -> "10:30 AM"
export const clockTime = (time) =>
  at('2000-01-01', time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();

// Past or future day in words: Today, Yesterday, Tomorrow, Monday (this week), or "12 Nov".
export function relativeDay(iso) {
  const n = daysFromToday(iso);
  if (n === 0) return 'Today';
  if (n === -1) return 'Yesterday';
  if (n === 1) return 'Tomorrow';
  if (n > -7 && n < 0) return fmt(iso, { weekday: 'long' });
  return shortDate(iso);
}

// Short form for upcoming lists: Today, Tomorrow or "Fri".
export function upcomingDay(iso) {
  const n = daysFromToday(iso);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return fmt(iso, { weekday: 'short' });
}

// "5 hours ago", "2 days ago", then "12 Nov" after a week. Input: an ISO date-time string.
export function timeAgo(isoDateTime) {
  const minutes = Math.round((Date.now() - new Date(isoDateTime).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return shortDate(localDay(isoDateTime));
}

// Short stamp for lists: "2h ago" today, "Mon" this week, else "3 Nov".
export function shortStamp(isoDateTime) {
  const day = localDay(isoDateTime);
  const n = daysFromToday(day);
  if (n === 0) {
    const hours = Math.max(1, Math.round((Date.now() - new Date(isoDateTime).getTime()) / 3_600_000));
    return `${hours}h ago`;
  }
  if (n > -7) return fmt(day, { weekday: 'short' });
  return shortDate(day);
}

// "Thu, 19 Nov, 9:00 AM" from an ISO date-time.
export const dateTimeLabel = (isoDateTime) => {
  const d = new Date(isoDateTime);
  const day = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  return `${day}, ${time}`;
};
