import { api } from '@/shared/api/client';

// Parent sign-in: a one-time code sent by SMS to the guardian's mobile.
// The refresh token travels only in the HttpOnly `ummeed_refresh` cookie (Path=/api/auth);
// the app never reads or stores it.

/** Digits in a sign-in code (backend setting CaregiverAuth:Otp:Length). */
export const OTP_LENGTH = 4;

export const authApi = {
  // Same 202 answer for every valid number, so it never tells whether an account exists.
  sendOtp: (mobile) => api.post('/api/auth/otp/send', { mobile }, { auth: false }),

  // Returns the same session as staff login (access token + refresh cookie).
  verifyOtp: (mobile, otp) => api.post('/api/auth/otp/verify', { mobile, otp }, { auth: false }),

  // Renews the session from the refresh cookie.
  refresh: () => api.post('/api/auth/login', {}, { auth: false }),

  logout: () => api.post('/api/auth/logout', {}, { auth: false }),
};

/** 10-digit Indian mobile from what the parent typed (spaces, '-', +91 / 91 / 0 prefix allowed), or null. */
export function toMobile(value) {
  const digits = value.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/**
 * What the mobile field keeps as the parent types or pastes: digits only, at most 10.
 * A pasted "+91 98765 43210" or "098765 43210" loses its prefix first.
 */
export function cleanMobileInput(raw) {
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 10) digits = digits.replace(/^(91|0)/, '');
  return digits.slice(0, 10);
}

/** Why a partly typed number can't be right yet, or null. `done` once the parent has left the field. */
export function mobileProblem(digits, done = false) {
  if (!digits) return null;
  if (!/^[6-9]/.test(digits)) return 'Mobile numbers start with 6, 7, 8 or 9.';
  if (done && digits.length < 10) return 'Please enter a 10-digit mobile number.';
  return null;
}

/** "98765 43210" */
export const formatMobile = (mobile) => `${mobile.slice(0, 5)} ${mobile.slice(5)}`;
