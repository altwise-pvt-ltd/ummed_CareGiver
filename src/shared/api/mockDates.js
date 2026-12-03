import { toLocalDate } from '@/shared/lib/format';

// Dates for sample data, relative to today, so demo screens always look current.

// YYYY-MM-DD, `days` from today (negative = past).
export const dayOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
};

// ISO date-time `hours` ago.
export const hoursAgo = (hours) => new Date(Date.now() - hours * 3_600_000).toISOString();

// ISO date-time on a day `days` from today at a local HH:mm.
export const atDay = (days, time) => new Date(`${dayOffset(days)}T${time}`).toISOString();

export const monthStart = (months) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  return d;
};
