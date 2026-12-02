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
