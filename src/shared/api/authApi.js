import { api } from '@/shared/api/client';

// Parent sign-in: a one-time code sent by SMS to the guardian's mobile.
// The refresh token travels only in the HttpOnly `ummeed_refresh` cookie (Path=/api/auth);
// the app never reads or stores it.

/** Digits in a sign-in code (backend setting CaregiverAuth:Otp:Length). */
export const OTP_LENGTH = 4;

// Backend sign-in limits the screen tells parents about. The API doesn't send them, so keep these
// in step with the backend's CaregiverAuth settings when those change.
/** Minutes a number is locked after too many wrong codes (the 423/429 answer to verify). */
export const OTP_LOCKOUT_MINUTES = 15;
/** Seconds before "Resend code" opens, when the send answer leaves out `resendAfterSeconds`. */
export const OTP_RESEND_SECONDS = 30;

export const authApi = {
  // Same 202 answer for every valid number, so it never tells whether an account exists.
  sendOtp: (mobile) => api.post('/api/auth/otp/send', { mobile }, { auth: false }),

  // Returns the same session as staff login (access token + refresh cookie).
  verifyOtp: (mobile, otp) => api.post('/api/auth/otp/verify', { mobile, otp }, { auth: false }),

  // Renews the session from the refresh cookie.
  refresh: () => api.post('/api/auth/login', {}, { auth: false }),

  logout: () => api.post('/api/auth/logout', {}, { auth: false }),
};
