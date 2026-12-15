// Only parents sign in here. The API calls their role 'Caregiver'; inside the app it is ROLES.CAREGIVER.
export const API_ROLE_CAREGIVER = 'Caregiver';

export const ROLES = {
  CAREGIVER: 'caregiver',
};

// The signed-in parent's role, shown in the account menu. Post and comment authors are labelled
// from the API's `author` (see features/feed/lib/posts.js), not from this.
export const ROLE_LABELS = {
  [ROLES.CAREGIVER]: 'Parent',
};

// The app's therapy codes and their names. The API has exactly these four therapies (Speech,
// Occupational, Physio, ABA). Special Education is a staff role in the API, not a therapy, so no
// session, goal or report carries it.
export const THERAPY_LABELS = {
  pt: 'Physiotherapy',
  ot: 'Occupational Therapy',
  speech: 'Speech Therapy',
  aba: 'ABA Therapy',
};

// The API names a therapy in full ("Occupational Therapy"); inside the app the codes above are used.
const API_THERAPY = {
  pt: 'Physiotherapy',
  ot: 'Occupational Therapy',
  speech: 'Speech Therapy',
  aba: 'ABA Therapy',
};

/**
 * App code -> the API's name, for query strings (C2 ?therapy=). An unknown value is sent as it is:
 * it came from the API (fromApiTherapy keeps names it doesn't know), so the API knows it.
 */
export const toApiTherapy = (code) => API_THERAPY[code] ?? code;

/** The API's name -> app code. A code passes through; an unknown value is kept as it is. */
export function fromApiTherapy(value) {
  if (value == null || value === '') return value;
  if (value in API_THERAPY || value in THERAPY_LABELS) return value;
  const name = String(value).trim().toLowerCase();
  return Object.keys(API_THERAPY).find((code) => API_THERAPY[code].toLowerCase() === name) ?? value;
}
