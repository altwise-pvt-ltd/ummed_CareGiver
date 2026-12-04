// Role keys as the app uses them. Parents only sign in here; staff roles are needed to label
// the authors of posts, sessions and reports.
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  BRANCH_ADMIN: 'branch_admin',
  SOCIAL_WORKER: 'social_worker',
  PSYCHOLOGIST: 'psychologist',
  PT: 'pt',
  OT: 'ot',
  SPEECH: 'speech',
  SPECIAL_EDUCATOR: 'special_educator',
  CAREGIVER: 'caregiver',
};

export const ROLE_LABELS = {
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.BRANCH_ADMIN]: 'Branch Admin',
  [ROLES.SOCIAL_WORKER]: 'Social Worker',
  [ROLES.PSYCHOLOGIST]: 'Psychologist',
  [ROLES.PT]: 'Physiotherapist',
  [ROLES.OT]: 'Occupational Therapist',
  [ROLES.SPEECH]: 'Speech Therapist',
  [ROLES.SPECIAL_EDUCATOR]: 'Special Educator',
  [ROLES.CAREGIVER]: 'Parent',
};

// Therapy type delivered by each therapist role.
export const THERAPY_LABELS = {
  [ROLES.PT]: 'Physiotherapy',
  [ROLES.OT]: 'Occupational Therapy',
  [ROLES.SPEECH]: 'Speech Therapy',
  [ROLES.SPECIAL_EDUCATOR]: 'Special Education',
  aba: 'ABA Therapy', // no ABA role; children, sessions and goals can still carry it
};

// The API names a therapy in full ("Occupational Therapy"); inside the app the codes above are used.
// Special Education is a role, not a therapy, in the API, so it has no API name.
const API_THERAPY = {
  [ROLES.PT]: 'Physiotherapy',
  [ROLES.OT]: 'Occupational Therapy',
  [ROLES.SPEECH]: 'Speech Therapy',
  aba: 'ABA Therapy',
};

/** App code -> the API's name, for query strings. */
export const toApiTherapy = (code) => API_THERAPY[code] ?? code;

/** The API's name -> app code. Codes (demo data) pass through; an unknown value is kept as it is. */
export function fromApiTherapy(value) {
  if (value == null || value === '') return value;
  if (value in API_THERAPY || value in THERAPY_LABELS) return value;
  const name = String(value).trim().toLowerCase();
  return Object.keys(API_THERAPY).find((code) => API_THERAPY[code].toLowerCase() === name) ?? value;
}
