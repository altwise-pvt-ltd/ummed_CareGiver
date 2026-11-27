// Dates for sample data, relative to today, so demo screens always look current.

const pad = (n) => String(n).padStart(2, '0');
const localDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// YYYY-MM-DD, `days` from today (negative = past).
export const dayOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return localDate(d);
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
