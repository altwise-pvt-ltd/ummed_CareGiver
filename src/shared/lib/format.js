export const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

// Short amounts for tight spaces, e.g. ₹12K or ₹1.2L.
export const formatCurrencyShort = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(amount);

export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

// Local calendar date of a Date as YYYY-MM-DD (toISOString would give the UTC date).
export const toLocalDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const today = () => toLocalDate(new Date());

// "2019-05-01" -> "7 years 6 months". Empty if the date is missing, invalid or in the future.
export function ageFromBirthDate(dob) {
  const [year, month, day] = String(dob ?? '').slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return '';
  const now = new Date();
  const months = (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month - (now.getDate() < day ? 1 : 0);
  if (months < 0) return '';
  const part = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (!years) return part(rest, 'month');
  return rest ? `${part(years, 'year')} ${part(rest, 'month')}` : part(years, 'year');
}

export const newId = (prefix) => `${prefix}${Date.now()}`;

// "Dr. Priya Nair" -> "PN"
export const initials = (name) =>
  name.replace(/^Dr\.\s*/, '').split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
