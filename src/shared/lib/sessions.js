// When a therapy session ends: its date and start time plus its length (45 minutes if not given).
// Used by the dev demo (demoApi.js) to tell past sessions from coming ones.

const startOf = (s) => new Date(`${s.date}T${s.time}`);
export const sessionEnd = (s) => new Date(startOf(s).getTime() + (s.durationMin ?? 45) * 60_000);
