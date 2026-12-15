// Mobile-number helpers for the parent sign-in form.

/** 10-digit Indian mobile from what the parent typed (spaces, '-', +91 / 91 / 0 prefix allowed), or null. */
export function toMobile(value) {
  const digits = value.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/**
 * What the mobile field keeps as the parent types or pastes: digits only.
 * A "+91 98765 43210" or "098765 43210" loses its prefix once exactly 10 digits follow it, so a
 * number that itself starts with 91 is never cut. While a 91 or 0 prefix is still being typed
 * digit by digit, the extra digits are kept (up to 12 or 11) instead of cutting the number at
 * 10, which would turn "91 98765 43210" into the wrong number "91987 65432".
 */
export function cleanMobileInput(raw) {
  const digits = raw.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
  const max = digits.startsWith('91') ? 12 : digits.startsWith('0') ? 11 : 10;
  return digits.slice(0, max);
}

export const MOBILE_TOO_SHORT = 'Please enter a 10-digit mobile number.';

/**
 * Why a partly typed number can't be right yet, or null. `done` once the parent has left the field.
 * An empty field is not a problem here: leaving it untouched shouldn't show an error.
 */
export function mobileProblem(digits, done = false) {
  if (!digits) return null;
  // A 91 or 0 prefix still being typed: it comes off by itself once the 10 digits are in.
  if (/^(?:91|0)/.test(digits) && digits.length > 10 && !done) return null;
  if (digits.length > 10) return 'Enter the 10 digits without +91 or 0 in front.';
  if (digits.startsWith('0') && !done) return null;
  if (!/^[6-9]/.test(digits)) return 'Mobile numbers start with 6, 7, 8 or 9.';
  if (done && digits.length < 10) return MOBILE_TOO_SHORT;
  return null;
}

/** "98765 43210" */
export const formatMobile = (mobile) => `${mobile.slice(0, 5)} ${mobile.slice(5)}`;
