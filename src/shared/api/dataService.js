import { caregiverApi } from '@/shared/api/caregiverApi';
import { apiUrl } from '@/shared/api/client';
import { fromApiTherapy, toApiTherapy } from '@/shared/constants/roles';
import { today } from '@/shared/lib/format';
import { addDays, periodRange, weekStart } from '@/shared/lib/practice';

// Data for the signed-in parent. Pages only talk to this module.
// Every call reads the /api/caregiver endpoints (caregiverApi.js). There is no mock data.
// The mappers below turn that JSON into what the pages use: string ids (they are compared with
// URL params such as ?child=10), a cover URL plus alt text, and app links without "/caregiver".
// The server enforces who may see what, from the access token alone: no function here takes the
// user. Pages still list `user` in their hook deps, so their data reloads when the parent changes.

const str = (value) => (value === null || value === undefined ? null : String(value));
/** An ApiError with this status and, if given, this `code` in its body (see ApiError in client.js). */
const isStatus = (err, status, code) => err?.status === status && (!code || err.body?.code === code);

export const COMMENT_MAX_LENGTH = 1000;

// Page sizes and windows: set here only (caregiverApi.js has no defaults).
export const SESSION_REPORTS_PAGE_SIZE = 8;
export const FEED_PAGE_SIZE = 5;
export const NOTIFICATIONS_PAGE_SIZE = 20;
/** The "Coming up" card covers today and this many days ahead (C3 `days`). */
export const COMING_UP_DAYS = 7;

// ---------- Mappers ----------
// The API sends therapies as full names ("Occupational Therapy"); pages use the app's codes (ot).
const withTherapy = (x) => (x && 'therapy' in x ? { ...x, therapy: fromApiTherapy(x.therapy) } : x);

// `counts` has no made-up zeros: a count the API leaves out stays undefined, and the tab shows no number.
const toChild = (c) => ({
  id: str(c.childId),
  name: c.fullName,
  age: c.ageYears,
  status: c.childStatus,
  therapies: (c.therapies ?? []).map(fromApiTherapy),
  centre: c.centre ?? null,
  nextReview: c.nextReview ?? null,
  glance: c.glance ?? {},
  counts: c.counts ?? {},
});

const toSession = (s) => ({ ...withTherapy(s), id: str(s.sessionId) });
const toGoal = (g) => ({ ...withTherapy(g), id: str(g.goalId) });
const toFee = (f) => ({ ...f, id: str(f.feeId) });
const toReport = (r) => ({ ...withTherapy(r), id: str(r.reportId) });

// The parent's own flags on a post. Every post shape (feed card, full post, sidebar event) has them in `mine`.
const NO_FLAGS = { helpful: false, thanks: false, saved: false, going: false };
const toPost = (p) => ({
  ...p,
  id: str(p.postId),
  cover: p.cover?.url ? apiUrl(p.cover.url) : null,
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
export const getMyChildren = async () => ((await caregiverApi.children())?.items ?? []).map(toChild);

/** Past sessions, newest first, a page at a time. `monthSummary` covers this month for all therapies. */
export const getChildSessionReports = async (childId, { therapy, page = 1, pageSize = SESSION_REPORTS_PAGE_SIZE } = {}) => {
  const filter = !therapy || therapy === 'all' ? undefined : toApiTherapy(therapy);
  const res = await caregiverApi.sessionReports(childId, { therapy: filter, page, pageSize });
  return { ...pageOf(res, toSession), monthSummary: res?.monthSummary ?? null };
};

/** Booked sessions and centre closures in the next COMING_UP_DAYS days. */
export const getComingUp = async (childId) => {
  const res = await caregiverApi.comingUp(childId, COMING_UP_DAYS);
  return { sessions: (res?.sessions ?? []).map(toSession), closures: res?.closures ?? [] };
};

/** `summary` is the server's ({ total, onTrack, needsPractice, achieved }), or null when it is left out. */
export const getChildGoals = async (childId) => {
  const res = await caregiverApi.goals(childId);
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

/**
 * One week of the home program (`week` = any date in it; default the server's current week), grouped
 * by therapy. `week.today` is the server's date: use it, not the phone's, for "this week" and open days.
 */
export const getHomeProgram = async (childId, week) => {
  const res = await caregiverApi.homeProgram(childId, week);
  const shown = res?.week?.start ? { ...res.week, today: res.week.today ?? today() } : fallbackWeek(week);
  return {
    week: shown,
    therapies: (res?.therapies ?? []).map((t) => ({ ...withTherapy(t), goals: (t.goals ?? []).map((g) => toHomeGoal(g, shown)) })),
  };
};

/** Logs practice for one day (adds or changes it). Returns `{ log, progress }` for that goal. */
export const logPractice = (goalId, date, { result = null, note = null } = {}) =>
  caregiverApi.logPractice(goalId, date, { result, note: note?.trim() || null });

/** Removes the log for one day. Already gone (404) counts as done. */
export async function removePractice(goalId, date) {
  try {
    await caregiverApi.removePractice(goalId, date);
  } catch (err) {
    if (!isStatus(err, 404)) throw err;
  }
}

/** The goal was held, achieved, stopped or moved back to sessions after the page loaded. */
export const isGoalLeftHomeProgram = (err) => isStatus(err, 409, 'GOAL_NOT_IN_HOME_PROGRAM');

/**
 * Fees for one year, plus everything still due (any year).
 * `due` and `yearTotals` are the server's, or null when it leaves them out: the page then shows
 * nothing for them rather than a guess such as "all paid up".
 */
export const getChildFees = async (childId, year) => {
  const res = await caregiverApi.fees(childId, year);
  return {
    ...res,
    availableYears: res?.availableYears ?? [],
    due: res?.due ? { ...res.due, items: (res.due.items ?? []).map(toFee) } : null,
    yearTotals: res?.yearTotals ?? null,
    monthlyPackagePerTherapy: res?.monthlyPackagePerTherapy ?? null,
    items: (res?.items ?? []).map(toFee),
  };
};

/** Shared reports, most recently shared first (C6 documents no order, so it is set here). */
export const getChildReports = async (childId) => {
  const items = ((await caregiverApi.reports(childId))?.items ?? []).map(toReport);
  return items.sort((a, b) => String(b.sharedOn ?? '').localeCompare(String(a.sharedOn ?? '')));
};

/** Downloads a shared report's PDF. Throws an ApiError (409 REPORT_PDF_NOT_READY while it is being made). */
export async function downloadChildReport(childId, report) {
  const { blob, filename } = await caregiverApi.reportPdf(childId, report.id);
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
/** category: all | articles | tips | events | notices | stories | saved (the F1 ?category= value). */
export const getFeed = async ({ category = 'all', topic, q, page = 1, pageSize = FEED_PAGE_SIZE } = {}) => {
  const res = await caregiverApi.feed({ category, topic: topic || undefined, q: q || undefined, page, pageSize });
  return { ...pageOf(res, toPost), featured: res?.featured ? toPost(res.featured) : null, hasSaved: Boolean(res?.hasSaved) };
};

/** Sidebar events send `going` at the top level; it is moved into `mine`, as on every other post. */
export const getFeedSidebar = async () => {
  const res = await caregiverApi.feedSidebar();
  return {
    pinnedNotices: (res?.pinnedNotices ?? []).map((p) => ({ ...p, id: str(p.postId), branchId: str(p.branchId) })),
    upcomingEvents: (res?.upcomingEvents ?? []).map(({ going, ...p }) => ({
      ...p,
      id: str(p.postId),
      mine: { ...NO_FLAGS, ...p.mine, going: Boolean(going ?? p.mine?.going) },
    })),
    popularTopics: res?.popularTopics ?? [],
  };
};

/** One post, or null when it doesn't exist or this parent can't see it (the API answers 404). */
export const getPost = async (postId) => {
  try {
    return toPost(await caregiverApi.post(postId));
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
export async function togglePostFlag(post, flag) {
  const on = !post.mine[flag];
  const forThisPost = (fn) => (p) => (p && p.id === post.id ? fn(p) : p);
  const withFlag = (p, count) => ({
    ...p,
    reactions: count === undefined || !(flag in p.reactions) ? p.reactions : { ...p.reactions, [flag]: count },
    mine: { ...p.mine, [flag]: on },
  });

  try {
    if (on) {
      const res = await caregiverApi.setReaction(post.id, flag); // 201 with the server's counts
      return forThisPost((p) => withFlag(p, res?.reactions?.[flag]));
    }
    await caregiverApi.removeReaction(post.id, flag); // 204, no body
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
export const getNotifications = async ({ filter = 'all', page = 1, pageSize = NOTIFICATIONS_PAGE_SIZE } = {}) => {
  const res = await caregiverApi.notifications({ filter, page, pageSize });
  return { ...pageOf(res, toNotification), unreadCount: res?.unreadCount ?? 0 };
};
export const getUnreadCount = async () => (await caregiverApi.unreadCount())?.unreadCount ?? 0;
export const markNotificationRead = (id) => caregiverApi.markNotificationRead(id);
export const markAllNotificationsRead = () => caregiverApi.markAllNotificationsRead();

// ---------- Comments (K1-K4) ----------
const COMMENT_PAGE_SIZE = 50;
const COMMENT_MAX_PAGES = 20; // 1,000 top-level comments; a safety stop, not a product limit

/**
 * All top-level comments, oldest first, each with its replies. null when the API's comments
 * switch is off (404). Every page is read: the list is oldest first, so stopping at the first
 * page would hide the newest comments, including the one the parent just wrote.
 */
export const getComments = async (postId) => {
  try {
    const all = new Map();
    for (let page = 1; page <= COMMENT_MAX_PAGES; page += 1) {
      const res = await caregiverApi.comments(postId, { page, pageSize: COMMENT_PAGE_SIZE });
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

export const addComment = async (postId, text, parentId = null) => {
  const body = typeof text === 'string' ? text.trim() : '';
  if (!body) throw new Error('Please write a comment first.');
  if (body.length > COMMENT_MAX_LENGTH) throw new Error(`Comments can be up to ${COMMENT_MAX_LENGTH} characters.`);
  return toComment(await caregiverApi.addComment(postId, body, parentId));
};

/**
 * K3/K4. A like that is already there or already gone counts as done. Unlike post reactions
 * (F4 needs the code ALREADY_SET), K3 documents no error code, so any 409 on a like counts as done.
 */
export const toggleCommentLike = async (comment) => {
  const on = !comment.likedByMe;
  try {
    await (on ? caregiverApi.likeComment(comment.id) : caregiverApi.unlikeComment(comment.id));
  } catch (err) {
    if (!isStatus(err, on ? 409 : 404)) throw err;
  }
};
