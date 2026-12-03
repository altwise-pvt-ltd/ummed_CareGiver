// Whole rupees as "₹1,500"; an amount with paise keeps them ("₹1,499.50"), rather than rounding.
// Both digit limits are set: INR defaults to 2 minimum, and older Safari throws if max < min.
export const formatCurrency = (amount) => {
  const digits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(amount);
};

// Local calendar date of a Date as YYYY-MM-DD (toISOString would give the UTC date).
export const toLocalDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const today = () => toLocalDate(new Date());

// "Dr. Priya Nair" -> "PN"
export const initials = (name) =>
  name.replace(/^Dr\.\s*/, '').split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
