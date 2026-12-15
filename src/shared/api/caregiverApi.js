import { api } from '@/shared/api/client';

// Parent endpoints (/api/caregiver/*), one function per request in the Bruno collection
// "11. Caregiver Portal". Each returns the API's JSON as is; dataService.js maps it for the pages.
// Every call needs a Caregiver token. A child, post or notification that isn't the parent's is 404.
// Page sizes and day counts have no defaults here: dataService.js sets them, in one place.

const qs = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
};
const id = (value) => encodeURIComponent(value);
const child = (childId) => `/api/caregiver/children/${id(childId)}`;

export const caregiverApi = {
  // ---------- My Child (C1-C7) ----------
  /** C1 `{ items: [child] }`: child switcher, feed "at a glance" cards and tab counts. */
  children: () => api.get('/api/caregiver/children'),
  /** C2 `{ items, page, pageSize, totalCount, monthSummary }`. `therapy` is optional. */
  sessionReports: (childId, { therapy, page, pageSize }) =>
    api.get(`${child(childId)}/session-reports${qs({ therapy, page, pageSize })}`),
  /** C3 `{ sessions, closures }` in the next `days` days (1-31). */
  comingUp: (childId, days) => api.get(`${child(childId)}/coming-up${qs({ days })}`),
  /** C4 `{ items, summary }`. On-hold and stopped goals are left out by the API. */
  goals: (childId) => api.get(`${child(childId)}/goals`),
  /** H1 `{ week, therapies: [{ therapy, therapistName, goals }] }`. `week` is any date in the week. */
  homeProgram: (childId, week) => api.get(`${child(childId)}/home-program${qs({ week })}`),
  /** H2 201 / 200 `{ log, progress }`. 409 GOAL_NOT_IN_HOME_PROGRAM when the goal has left the program. */
  logPractice: (goalId, date, body) => api.put(`/api/caregiver/goals/${id(goalId)}/practice/${id(date)}`, body),
  /** H3 204. 404 when there is no log for that day. */
  removePractice: (goalId, date) => api.delete(`/api/caregiver/goals/${id(goalId)}/practice/${id(date)}`),
  /** C5 `{ year, availableYears, due, yearTotals, monthlyPackagePerTherapy, items }`. */
  fees: (childId, year) => api.get(`${child(childId)}/fees${qs({ year })}`),
  /** C6 `{ items }`: reports shared with the family, one entry per report (its latest version). No order is documented. */
  reports: (childId) => api.get(`${child(childId)}/reports`),
  /** C7 the PDF as `{ blob, filename }`. 409 REPORT_PDF_NOT_READY while it is being made. */
  reportPdf: (childId, reportId) => api.download(`${child(childId)}/reports/${id(reportId)}/pdf`, 'application/pdf'),

  // ---------- Feed (F1-F5) ----------
  /** F1 `{ featured, items, page, pageSize, totalCount, hasSaved }`. */
  feed: ({ category, topic, q, page, pageSize }) =>
    api.get(`/api/caregiver/feed${qs({ category, topic, q, page, pageSize })}`),
  /** F2 `{ pinnedNotices, upcomingEvents, popularTopics }`. */
  feedSidebar: () => api.get('/api/caregiver/feed/sidebar'),
  /** F3 a post card plus `bodyDoc`, `video` and `commentsEnabled`. */
  post: (postId) => api.get(`/api/caregiver/posts/${id(postId)}`),
  /** F4 201 `{ postId, reactions, mine }`. 409 ALREADY_SET when it is already on. flag: helpful | thanks | saved | going */
  setReaction: (postId, flag) => api.post(`/api/caregiver/posts/${id(postId)}/reactions/${id(flag)}`),
  /** F5 204. 404 when it was not set. */
  removeReaction: (postId, flag) => api.delete(`/api/caregiver/posts/${id(postId)}/reactions/${id(flag)}`),

  // ---------- Notifications (N1-N4) ----------
  /** N1 `{ items, page, pageSize, totalCount, unreadCount }`. filter: all | unread | child | community | notices */
  notifications: ({ filter, page, pageSize }) =>
    api.get(`/api/caregiver/notifications${qs({ filter, page, pageSize })}`),
  /** N2 `{ unreadCount }` for the nav badge. */
  unreadCount: () => api.get('/api/caregiver/notifications/unread-count'),
  /** N3 204. */
  markNotificationRead: (notificationId) => api.patch(`/api/caregiver/notifications/${id(notificationId)}/read`),
  /** N4 204. */
  markAllNotificationsRead: () => api.post('/api/caregiver/notifications/read-all'),

  // ---------- Comments (K1-K4). The API answers 404 while its comments switch is off. ----------
  /** K1 `{ items, page, pageSize, totalCount }`: top-level comments with `replies`. */
  comments: (postId, { page, pageSize }) =>
    api.get(`/api/caregiver/posts/${id(postId)}/comments${qs({ page, pageSize })}`),
  /** K2 201 the new comment (pending until the centre approves it, unless the post skips review). */
  addComment: (postId, text, parentCommentId = null) =>
    api.post(`/api/caregiver/posts/${id(postId)}/comments`, { text, parentCommentId }),
  /** K3 like a comment. 409 when it is already liked (no error code documented, unlike F4's ALREADY_SET). */
  likeComment: (commentId) => api.post(`/api/caregiver/comments/${id(commentId)}/like`),
  /** K4 take a like back. 404 when there is no like to remove. */
  unlikeComment: (commentId) => api.delete(`/api/caregiver/comments/${id(commentId)}/like`),
};
