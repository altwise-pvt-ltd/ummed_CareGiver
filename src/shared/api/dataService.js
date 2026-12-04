import { caregiverApi } from '@/shared/api/caregiverApi';
import { fromApiTherapy, toApiTherapy } from '@/shared/constants/roles';
import { today } from '@/shared/lib/format';
import { addDays, periodRange, weekStart } from '@/shared/lib/practice';

// Data for the signed-in parent. Pages only talk to this module.
// A real parent reads the /api/caregiver endpoints (caregiverApi.js). The dev demo parent has no
// token, so the same calls are answered from mock data (demoApi.js) with the same JSON shapes.
// The mappers below turn that JSON into what the pages use: string ids (they are compared with
// URL params such as ?child=10), a cover URL plus alt text, and app links without "/caregiver".
// The server enforces who may see what; these functions only shape and combine the answers.

// The demo API is loaded on first use. Every call is async either way, so pages can't tell the
// difference. Production builds replace import.meta.env.DEV with false, which drops this branch
// and the mock data behind it from the bundle.
const demoSource = (user) => new Proxy({}, {
  get: (_, name) => async (...args) => {
    const { demoApiFor } = await import('@/shared/api/demoApi');
    return demoApiFor(user)[name](...args);
  },
});
const source = (user) => (import.meta.env.DEV && user?.isDemo ? demoSource(user) : caregiverApi);
const str = (value) => (value === null || value === undefined ? null : String(value));
const isStatus = (err, status, code) => err?.status === status && (!code || err.details?.code === code);

export const COMMENT_MAX_LENGTH = 1000;

// ---------- Mappers ----------
// The API sends therapies as full names ("Occupational Therapy"); pages use the app's codes (ot).
const withTherapy = (x) => (x && 'therapy' in x ? { ...x, therapy: fromApiTherapy(x.therapy) } : x);

const toChild = (c) => ({
  id: str(c.childId),
  name: c.fullName,
  age: c.ageYears,
  status: c.childStatus,
  therapies: (c.therapies ?? []).map(fromApiTherapy),
  centre: c.centre ?? null,
  nextReview: c.nextReview ?? null,
  glance: c.glance ?? {},
  counts: { sessionReports: 0, childReports: 0, goals: 0, homeGoals: 0, ...c.counts },
});

const toSession = (s) => ({ ...withTherapy(s), id: str(s.sessionId) });
const toGoal = (g) => ({ ...withTherapy(g), id: str(g.goalId) });
const toFee = (f) => ({ ...f, id: str(f.feeId) });
const toReport = (r) => ({ ...withTherapy(r), id: str(r.reportId) });

const NO_FLAGS = { helpful: false, thanks: false, saved: false, going: false };
const toPost = (p) => ({
  ...p,
  id: str(p.postId),
  cover: p.cover?.url ?? null,
  coverAlt: p.cover?.alt ?? '',
  topics: p.topics ?? [],
  reactions: { helpful: 0, thanks: 0, ...p.reactions },
  mine: { ...NO_FLAGS, ...p.mine },
  commentCount: p.commentCount ?? 0,
});

const toComment = (c) => ({ ...c, id: str(c.commentId), replies: (c.replies ?? []).map(toComment) });

/**
 * Notification links from the API are server-built paths under /caregiver (e.g. /caregiver/feed/12).
 * This app's pages sit at the root, so the prefix goes. Anything that isn't a plain in-app path
 * (an absolute or protocol-relative URL) falls back to the notifications page.
 */
export function appPath(link) {
  if (typeof link !== 'string' || !link.startsWith('/') || link.startsWith('//') || link.startsWith('/\\')) {
    return '/notifications';
  }
  const path = link.replace(/^\/caregiver(?=$|[/?#])/, '');
  return path.startsWith('/') ? path : `/${path}`;
}

const toNotification = (n) => ({ ...withTherapy(n), id: str(n.notificationId), link: appPath(n.link) });

const pageOf = (res, map) => ({ ...res, items: (res?.items ?? []).map(map), totalCount: res?.totalCount ?? 0 });

// ---------- My Child (C1-C7) ----------
export const getMyChildren = async (user) => ((await source(user).children())?.items ?? []).map(toChild);

/** Past sessions, newest first, a page at a time. `monthSummary` covers this month for all therapies. */
export const getChildSessionReports = async (user, childId, { therapy, page = 1, pageSize = 8 } = {}) => {
  const filter = !therapy || therapy === 'all' ? undefined : user?.isDemo ? therapy : toApiTherapy(therapy);
  const res = await source(user).sessionReports(childId, { therapy: filter, page, pageSize });
  return { ...pageOf(res, toSession), monthSummary: res?.monthSummary ?? null };
};

/** Booked sessions and centre closures in the next `days` days. */
export const getComingUp = async (user, childId, days = 7) => {
  const res = await source(user).comingUp(childId, days);
  return { sessions: (res?.sessions ?? []).map(toSession), closures: res?.closures ?? [] };
};

export const getChildGoals = async (user, childId) => {
  const res = await source(user).goals(childId);
  return { items: (res?.items ?? []).map(toGoal), summary: res?.summary ?? null };
};

// ---------- Home program (H1-H3) ----------
// Fallbacks for fields a response may leave out, so a partial answer still renders.
// A goal without a target count shows no progress bar. Without `canLog` the days stay open:
// the server still checks every log.
// Without `progress`, the period is the one the server would show (the one holding today in the
// current week, else the week's last day), and it counts the logs this answer has for it.
const toHomeGoal = (g, week) => {
  const target = { count: 0, period: 'Week', ...g.target };
  const logs = (g.logs ?? []).filter((l) => l?.date);
  const now = week.today ?? today();
  const fallback = () => {
    const range = periodRange(now >= week.start && now <= week.end ? now : week.end, target.period);
    return { ...range, done: logs.filter((l) => l.date >= range.start && l.date <= range.end).length };
  };
  return {
    ...g,
    id: str(g.goalId),
    target,
    progress: g.progress ?? fallback(),
    canLog: g.canLog ?? true,
    logs,
  };
};

/** The requested week when the response leaves `week` out. */
const fallbackWeek = (week) => {
  const start = weekStart(week || today());
  return { start, end: addDays(start, 6), today: today() };
};

/** One week of the home program (`week` = any date in it; default this week), grouped by therapy. */
export const getHomeProgram = async (user, childId, week) => {
  const res = await source(user).homeProgram(childId, week);
  const shown = res?.week?.start ? res.week : fallbackWeek(week);
  return {
    week: shown,
    therapies: (res?.therapies ?? []).map((t) => ({ ...withTherapy(t), goals: (t.goals ?? []).map((g) => toHomeGoal(g, shown)) })),
  };
};

/** Logs practice for one day (adds or changes it). Returns `{ log, progress }` for that goal. */
export const logPractice = (user, goalId, date, { result = null, note = null } = {}) =>
  source(user).logPractice(goalId, date, { result, note: note?.trim() || null });

/** Removes the log for one day. Already gone (404) counts as done. */
export async function removePractice(user, goalId, date) {
  try {
    await source(user).removePractice(goalId, date);
  } catch (err) {
    if (!isStatus(err, 404)) throw err;
  }
}

/** The goal was held, achieved, stopped or moved back to sessions after the page loaded. */
export const isGoalLeftHomeProgram = (err) => isStatus(err, 409, 'GOAL_NOT_IN_HOME_PROGRAM');

/** Fees for one year, plus everything still due (any year). */
export const getChildFees = async (user, childId, year) => {
  const res = await source(user).fees(childId, year);
  return {
    ...res,
    availableYears: res?.availableYears ?? [],
    due: { totalAmount: 0, earliestDueDate: null, isOverdue: false, ...res?.due, items: (res?.due?.items ?? []).map(toFee) },
    yearTotals: { paid: 0, pending: 0, ...res?.yearTotals },
    monthlyPackagePerTherapy: res?.monthlyPackagePerTherapy ?? null,
    items: (res?.items ?? []).map(toFee),
  };
};

export const getChildReports = async (user, childId) => ((await source(user).reports(childId))?.items ?? []).map(toReport);

/** Downloads a shared report's PDF. Throws an ApiError (409 REPORT_PDF_NOT_READY while it is being made). */
export async function downloadChildReport(user, childId, report) {
  const { blob, filename } = await source(user).reportPdf(childId, report.id);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename ?? `${report.title || 'report'}-v${report.version ?? 1}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const isPdfNotReady = (err) => isStatus(err, 409, 'REPORT_PDF_NOT_READY');

// ---------- Feed (F1-F5) ----------
/** category: all | articles | tips | events | notices | stories | saved */
export const getFeed = async (user, { category = 'all', topic, q, page = 1, pageSize = 5 } = {}) => {
  const res = await source(user).feed({ category, topic: topic || undefined, q: q || undefined, page, pageSize });
  return { ...pageOf(res, toPost), featured: res?.featured ? toPost(res.featured) : null, hasSaved: Boolean(res?.hasSaved) };
};

export const getFeedSidebar = async (user) => {
  const res = await source(user).feedSidebar();
  return {
    pinnedNotices: (res?.pinnedNotices ?? []).map((p) => ({ ...p, id: str(p.postId), branchId: str(p.branchId) })),
    upcomingEvents: (res?.upcomingEvents ?? []).map((p) => ({ ...p, id: str(p.postId), going: Boolean(p.going) })),
    popularTopics: res?.popularTopics ?? [],
  };
};

/** One post, or null when it doesn't exist or this parent can't see it (the API answers 404). */
export const getPost = async (user, postId) => {
  try {
    return toPost(await source(user).post(postId));
  } catch (err) {
    if (isStatus(err, 404)) return null;
    throw err;
  }
};

/**
 * Turns one of the parent's own flags on a post on or off: helpful | thanks | saved | going.
 * Returns an updater, `(post) => post`, for the post as it is on screen once the answer arrives.
 * It only changes this flag and its count, so two taps on different flags at once can't undo each
 * other, and it leaves any other post alone (the parent may have moved on to another post).
 */
export async function togglePostFlag(user, post, flag) {
  const api = source(user);
  const on = !post.mine[flag];
  const forThisPost = (fn) => (p) => (p && p.id === post.id ? fn(p) : p);
  const withFlag = (p, count) => ({
    ...p,
    reactions: count === undefined || !(flag in p.reactions) ? p.reactions : { ...p.reactions, [flag]: count },
    mine: { ...p.mine, [flag]: on },
  });

  try {
    if (on) {
      const res = await api.setReaction(post.id, flag); // 201 with the server's counts
      return forThisPost((p) => withFlag(p, res?.reactions?.[flag]));
    }
    await api.removeReaction(post.id, flag); // 204, no body
  } catch (err) {
    // Already the way we asked (another tab, or a double tap): show it that way.
    const alreadyThere = on ? isStatus(err, 409, 'ALREADY_SET') : isStatus(err, 404);
    if (!alreadyThere) throw err;
    return forThisPost((p) => withFlag(p));
  }
  return forThisPost((p) => withFlag(p, flag in p.reactions ? Math.max(0, p.reactions[flag] - 1) : undefined));
}

// ---------- Notifications (N1-N4) ----------
/** filter: all | unread | child | community | notices */
export const getNotifications = async (user, { filter = 'all', page = 1, pageSize = 20 } = {}) => {
  const res = await source(user).notifications({ filter, page, pageSize });
  return { ...pageOf(res, toNotification), unreadCount: res?.unreadCount ?? 0 };
};
export const getUnreadCount = async (user) => (await source(user).unreadCount())?.unreadCount ?? 0;
export const markNotificationRead = (user, id) => source(user).markNotificationRead(id);
export const markAllNotificationsRead = (user) => source(user).markAllNotificationsRead();

// ---------- Comments (K1-K4) ----------
const COMMENT_PAGE_SIZE = 50;
const COMMENT_MAX_PAGES = 20; // 1,000 top-level comments; a safety stop, not a product limit

/**
 * All top-level comments, oldest first, each with its replies. null when the API's comments
 * switch is off (404). Every page is read: the list is oldest first, so stopping at the first
 * page would hide the newest comments, including the one the parent just wrote.
 */
export const getComments = async (user, postId) => {
  try {
    const all = new Map();
    for (let page = 1; page <= COMMENT_MAX_PAGES; page += 1) {
      const res = await source(user).comments(postId, { page, pageSize: COMMENT_PAGE_SIZE });
      const items = res?.items ?? [];
      items.forEach((c) => all.set(String(c.commentId), c));
      if (items.length < COMMENT_PAGE_SIZE || all.size >= (res?.totalCount ?? 0)) break;
    }
    return [...all.values()].map(toComment);
  } catch (err) {
    if (isStatus(err, 404)) return null;
    throw err;
  }
};

export const addComment = async (user, postId, text, parentId = null) => {
  const body = typeof text === 'string' ? text.trim() : '';
  if (!body) throw new Error('Please write a comment first.');
  if (body.length > COMMENT_MAX_LENGTH) throw new Error(`Comments can be up to ${COMMENT_MAX_LENGTH} characters.`);
  return toComment(await source(user).addComment(postId, body, parentId));
};

/** K3/K4. Like post reactions, a like that is already there (409) or already gone (404) counts as done. */
export const toggleCommentLike = async (user, comment) => {
  const on = !comment.likedByMe;
  try {
    await (on ? source(user).likeComment(comment.id) : source(user).unlikeComment(comment.id));
  } catch (err) {
    if (!isStatus(err, on ? 409 : 404)) throw err;
  }
};
