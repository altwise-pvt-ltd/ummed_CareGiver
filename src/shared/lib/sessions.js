// Rules for a therapy session's life cycle, shared by the data service and the pages.
// A session is booked ("Scheduled"); once it ends without a summary it "needs notes";
// writing the summary makes it Completed (attended) or Missed.

export const EDIT_WINDOW_DAYS = 7;

const startOf = (s) => new Date(`${s.date}T${s.time}`);
export const sessionStart = startOf;
export const sessionEnd = (s) => new Date(startOf(s).getTime() + (s.durationMin ?? 45) * 60_000);

/**
 * Where a session is now:
 * upcoming | in_progress | needs_notes | written | cancelled | postponed
 */
export function phaseOf(s, now = new Date()) {
  if (s.status === 'Cancelled') return 'cancelled';
  if (s.status === 'Postponed') return 'postponed';
  if (s.status === 'Completed' || s.status === 'Missed') return 'written';
  if (now < startOf(s)) return 'upcoming';
  if (now < sessionEnd(s)) return 'in_progress';
  return 'needs_notes';
}

// A summary opens when the session ends. An assessment report can be filled in during the visit.
export const canWrite = (s, now = new Date()) => {
  const phase = phaseOf(s, now);
  return phase === 'needs_notes' || (s.kind === 'assessment' && phase === 'in_progress');
};

// Written summaries and reports can be changed for 7 days.
export const editableUntil = (s) =>
  s.summaryAt ? new Date(new Date(s.summaryAt).getTime() + EDIT_WINDOW_DAYS * 86_400_000) : null;
export const canEdit = (s, now = new Date()) => phaseOf(s, now) === 'written' && now < editableUntil(s);

// Only booked sessions that haven't ended can move.
export const canPostpone = (s, now = new Date()) => phaseOf(s, now) === 'upcoming';

// ---------- Goal progress: 4 steps for therapists, a % bar for parents ----------
export const GOAL_LEVELS = ['Not started', 'Emerging', 'Progressing', 'Achieved'];
export const LEVEL_PERCENT = { 'Not started': 0, Emerging: 33, Progressing: 66, Achieved: 100 };

export function goalLevel(goal) {
  if (goal.level) return goal.level;
  if (goal.status === 'Achieved' || goal.progress >= 100) return 'Achieved';
  if (!goal.progress) return 'Not started';
  return goal.progress < 50 ? 'Emerging' : 'Progressing';
}
