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
};
