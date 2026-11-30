import { ApiError } from '@/shared/api/client';
import * as db from '@/shared/api/mockData';
import { centreClosures, feePlan, homePracticeLogs } from '@/shared/api/caregiverMockData'; // also adds the demo family to db
import * as community from '@/shared/api/communityMockData';
import { ROLE_LABELS } from '@/shared/constants/roles';
import { today } from '@/shared/lib/format';
import { sessionEnd } from '@/shared/lib/sessions';
import {
  LOG_WINDOW_DAYS, MAX_WEEKS_BACK, addDays, canLogOn, periodRange, weekStart,
} from '@/shared/lib/practice';

// The demo parent (dev builds only, see authStore) has no token, so their pages read mock data.
// Each function answers like the matching caregiverApi call: same JSON shapes, same 404 / 409
// rules. That way the demo goes through the same mapping and page code as a real parent.
// Kept in memory, so changes reset on reload.

const notFound = () => new ApiError("We couldn't find that. It may have been removed.", 404, { status: 404 });
const conflict = (code, detail) => new ApiError(detail, 409, { status: 409, code, detail });
const badRequest = (detail) => new ApiError(detail, 400, { status: 400, detail });

const paged = (list, page = 1, pageSize = 20) => ({
  items: list.slice((page - 1) * pageSize, page * pageSize),
  page,
  pageSize,
  totalCount: list.length,
});
const byDateDesc = (a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);
const byDateAsc = (a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
const staff = (userId) => db.users.find((u) => u.id === userId) ?? null;
const staffName = (userId) => staff(userId)?.name ?? null;
const daysAhead = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function demoApiFor(user) {
  // ---------- My children ----------
  const myChildren = () =>
    db.children.filter((c) => c.caregiverIds?.includes(user.id)).sort((a, b) => a.name.localeCompare(b.name));
  const myChild = (childId) => {
    const child = myChildren().find((c) => c.id === String(childId));
    if (!child) throw notFound();
    return child;
  };
  const centre = (branchId) => {
    const b = db.branches.find((x) => x.id === branchId);
    return b ? { branchId: b.id, name: b.name, city: b.city, phone: b.phone } : null;
  };

  // Session reports: therapy sessions that have happened. Assessment visits are for the branch only.
  const sessionReports = (childId) =>
    db.sessions.filter((s) => s.childId === childId && s.status !== 'Scheduled' && s.kind !== 'assessment').sort(byDateDesc);
  const upcomingSessions = (childId) =>
    db.sessions
      .filter((s) => s.childId === childId && s.status === 'Scheduled' && s.kind !== 'assessment' && sessionEnd(s) > new Date())
      .sort(byDateAsc);
  // Parents only see goals the team is working on or has achieved.
  const visibleGoals = (childId) => db.goals.filter((g) => g.childId === childId && g.status !== 'Stopped' && g.status !== 'On hold');
  const sharedReports = (childId) =>
    db.reports.filter((r) => r.childId === childId && r.sharedWithFamily).sort((a, b) => b.generatedOn.localeCompare(a.generatedOn));
  // Overdue is worked out on read: unpaid and past its due date.
  const feeStatus = (f) => (f.status !== 'Paid' && f.dueDate < today() ? 'Overdue' : f.status);
  const childFees = (childId) => db.fees.filter((f) => f.childId === childId);
  const isDue = (f) => feeStatus(f) !== 'Paid';
  const feeYear = (f) => Number((f.paidOn ?? f.dueDate).slice(0, 4));

  // ---------- Home program (home program spec) ----------
  // A goal is in the home program when it is practised at home and Active (goals spec §4.4).
  const practiceAt = (g) => g.practiceAt ?? 'Session';
  const homeGoals = (childId) =>
    db.goals.filter((g) => g.childId === childId && practiceAt(g) === 'Home' && (g.status ?? 'Active') === 'Active');
  const logsOf = (goalId) => homePracticeLogs.filter((l) => l.goalId === goalId);
  const doneIn = (goalId, { start, end }) => logsOf(goalId).filter((l) => l.date >= start && l.date <= end).length;
  const logDto = (l) => ({ date: l.date, result: l.result ?? null, note: l.note ?? null });
  // The period shown for a goal: the one holding today in the current week, else the week's last day.
  const progressFor = (g, week) => {
    const range = periodRange(week.start === weekStart(today()) ? today() : week.end, g.homeTarget.period);
    return { ...range, done: doneIn(g.id, range) };
  };
  // A goal of this parent's child, for logging. Not linked or not found: 404; left the program: 409.
  const loggableGoal = (goalId) => {
    const g = db.goals.find((x) => x.id === String(goalId));
    if (!g || !myChildren().some((c) => c.id === g.childId)) throw notFound();
    if (!homeGoals(g.childId).includes(g)) {
      throw conflict('GOAL_NOT_IN_HOME_PROGRAM', 'This goal is no longer in your home program.');
    }
    return g;
  };
  const checkLogDate = (g, date) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || !canLogOn(date, g.startDate)) {
      throw badRequest(`You can log practice for today and the last ${LOG_WINDOW_DAYS} days.`);
    }
  };

  const goalSummary = (goals) => ({
    total: goals.length,
    onTrack: goals.filter((g) => g.status !== 'Achieved' && (g.trend === 'on_track' || g.trend === 'almost')).length,
    needsPractice: goals.filter((g) => g.status !== 'Achieved' && g.trend === 'needs_practice').length,
    achieved: goals.filter((g) => g.status === 'Achieved').length,
  });

  const childDto = (c) => {
    const latest = sessionReports(c.id).find((s) => s.status === 'Completed');
    const next = upcomingSessions(c.id)[0];
    const assessment = db.assessments
      .filter((a) => a.childId === c.id && a.status === 'Scheduled' && a.date >= today())
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    const due = childFees(c.id).filter(isDue);
    return {
      childId: c.id,
      fullName: c.name,
      ageYears: c.age,
      childStatus: c.status,
      therapies: c.therapies,
      centre: centre(c.branchId),
      nextReview: c.nextReview ?? null,
      glance: {
        latestCompletedSession: latest ? { therapy: latest.therapy, date: latest.date } : null,
        nextSession: next ? { therapy: next.therapy, date: next.date, time: next.time } : null,
        nextAssessment: assessment ? { type: assessment.type, date: assessment.date, time: assessment.time ?? null } : null,
        feesDue: due.length
          ? { totalAmount: due.reduce((sum, f) => sum + f.amount, 0), earliestDueDate: due.map((f) => f.dueDate).sort()[0], count: due.length }
          : null,
        goals: goalSummary(visibleGoals(c.id)),
        homePractice: homeGoals(c.id).length
          ? {
            goals: homeGoals(c.id).length,
            onTarget: homeGoals(c.id).filter((g) => doneIn(g.id, periodRange(today(), g.homeTarget.period)) >= g.homeTarget.count).length,
          }
          : null,
      },
      counts: {
        sessionReports: sessionReports(c.id).length,
        childReports: sharedReports(c.id).length,
        goals: visibleGoals(c.id).length,
        homeGoals: homeGoals(c.id).length,
      },
    };
  };

  const sessionDto = (s) => {
    const done = s.status === 'Completed';
    return {
      sessionId: s.id,
      therapy: s.therapy,
      therapistName: staffName(s.therapistId),
      date: s.date,
      time: s.time,
      durationMin: s.durationMin ?? 45,
      status: s.status,
      notes: done ? s.notes || null : null,
      mood: done ? s.mood || null : null,
      homeActivity: done ? s.homeActivity || null : null,
      missedReason: s.status === 'Missed' ? s.missedReason ?? null : null,
      postponedTo: s.postponedTo ?? null,
      postponeReason: s.postponeReason ?? null,
      editedAt: s.editedAt ?? null,
    };
  };

  const feeDto = (f) => ({
    feeId: f.id,
    description: f.description,
    detail: f.detail ?? null,
    amount: f.amount,
    dueDate: f.dueDate,
    status: feeStatus(f),
    paidOn: f.paidOn ?? null,
    receiptNo: f.receiptNo ?? null,
  });
  const feeOrder = (a, b) => (b.paidOn ?? b.dueDate).localeCompare(a.paidOn ?? a.dueDate);

  // ---------- Community ----------
  // A parent sees posts for every centre (branchId null) plus the centres their children attend.
  const myCentres = () => new Set(myChildren().map((c) => c.branchId));
  const isLive = (p) => p.status === 'published' || (p.status === 'scheduled' && new Date(p.publishAt) <= new Date());
  const canSee = (p) => isLive(p) && (p.branchId === null || myCentres().has(p.branchId));
  const visiblePost = (postId) => {
    const post = community.posts.find((p) => p.id === String(postId));
    if (!post || !canSee(post)) throw notFound();
    return post;
  };
  const stateFor = (postId) => {
    community.postState[user.id] ??= {};
    community.postState[user.id][postId] ??= {};
    return community.postState[user.id][postId];
  };
  const mine = (postId) => {
    const s = stateFor(postId);
    return { helpful: Boolean(s.helpful), thanks: Boolean(s.thanks), saved: Boolean(s.saved), going: Boolean(s.going) };
  };

  const authorOf = (p) => {
    if (!p.authorId) {
      return { kind: 'parent', name: p.authorName ?? 'A parent', role: 'Parent', centre: 'Ummeed parent community' };
    }
    const person = staff(p.authorId);
    const city = db.branches.find((b) => b.id === person?.branchId)?.city;
    return {
      kind: 'staff',
      name: person?.name ?? 'Ummeed team',
      role: ROLE_LABELS[person?.role] ?? '',
      centre: city ? `Ummeed ${city}` : 'Ummeed',
    };
  };

  const postCard = (p) => ({
    postId: p.id,
    type: p.type,
    title: p.title,
    excerpt: p.excerpt,
    cover: p.cover ? { url: p.cover, alt: p.coverAlt ?? '' } : null,
    topics: p.topics ?? [],
    author: authorOf(p),
    branchId: p.branchId,
    publishedOn: p.publishedOn,
    readMin: p.readMin,
    pinned: Boolean(p.pinned),
    featured: Boolean(p.featured),
    event: p.event ?? null,
    reactions: { helpful: p.reactions.helpful, thanks: p.reactions.thanks },
    commentCount: community.comments.filter((c) => c.postId === p.id && c.status === 'approved').length,
    mine: mine(p.id),
  });

  const livePosts = () =>
    community.posts.filter(canSee).sort((a, b) => b.publishedOn.localeCompare(a.publishedOn));

  const CATEGORY_TYPES = {
    articles: ['article', 'video'], tips: ['tip'], events: ['event'], notices: ['notice'], stories: ['story'],
  };
  const NOTIFICATION_GROUPS = {
    child: ['session_report', 'child_report', 'fee', 'home_program'],
    community: ['reply', 'article', 'story', 'event'],
    notices: ['notice'],
  };

  // ---------- Comments ----------
  const likedSet = () => {
    community.likedComments[user.id] ??= new Set();
    return community.likedComments[user.id];
  };
  const commentDto = (c, replies = []) => {
    const hidden = c.status === 'hidden';
    const author = c.author.kind === 'staff'
      ? { kind: 'staff', name: staffName(c.author.staffId) ?? 'Ummeed team' }
      : { kind: 'parent', name: c.author.name };
    return {
      commentId: c.id,
      text: hidden ? '' : c.text,
      at: c.at,
      status: c.status,
      author: hidden ? null : author,
      likes: c.likes,
      likedByMe: likedSet().has(c.id),
      isMine: c.author.caregiverId === user.id,
      replies,
    };
  };
  const visibleComments = (postId) =>
    community.comments.filter((c) => c.postId === postId && (c.status !== 'pending' || c.author.caregiverId === user.id));
  const likeable = (commentId) => {
    const comment = community.comments.find((c) => c.id === String(commentId));
    if (!comment || comment.status !== 'approved') throw notFound();
    visiblePost(comment.postId);
    return comment;
  };

  return {
    children: async () => ({ items: myChildren().map(childDto) }),

    sessionReports: async (childId, { therapy, page = 1, pageSize = 20 } = {}) => {
      const c = myChild(childId);
      const all = sessionReports(c.id);
      const month = today().slice(0, 7);
      const thisMonth = all.filter((s) => s.date.startsWith(month));
      return {
        ...paged(all.filter((s) => !therapy || s.therapy === therapy).map(sessionDto), page, pageSize),
        monthSummary: {
          month,
          attended: thisMonth.filter((s) => s.status === 'Completed').length,
          missed: thisMonth.filter((s) => s.status === 'Missed').length,
        },
      };
    },

    comingUp: async (childId, days = 7) => {
      const c = myChild(childId);
      const until = daysAhead(days);
      return {
        sessions: upcomingSessions(c.id)
          .filter((s) => s.date <= until)
          .map((s) => ({
            sessionId: s.id, therapy: s.therapy, therapistName: staffName(s.therapistId), date: s.date, time: s.time, durationMin: s.durationMin ?? 45,
          })),
        closures: centreClosures
          .filter((x) => x.branchId === c.branchId && x.date >= today() && x.date <= until)
          .map(({ date, reason }) => ({ date, reason })),
      };
    },

    goals: async (childId) => {
      const goals = visibleGoals(myChild(childId).id);
      return {
        items: goals
          .slice()
          .sort((a, b) => a.therapy.localeCompare(b.therapy) || (b.updatedOn ?? '').localeCompare(a.updatedOn ?? ''))
          .map((g) => {
            const achieved = g.status === 'Achieved';
            return {
              goalId: g.id,
              therapy: g.therapy,
              description: g.description,
              targetDate: g.targetDate,
              progress: achieved ? 100 : g.progress,
              status: achieved ? 'Achieved' : 'Active',
              trend: achieved ? 'achieved' : g.trend ?? null,
              achievedOn: achieved ? g.achievedOn ?? g.updatedOn ?? null : null,
              updatedOn: g.updatedOn ?? null,
              updatedByName: staffName(g.updatedBy),
              practiceAt: practiceAt(g),
            };
          }),
        summary: goalSummary(goals),
      };
    },

    // H1. One week of the home program, grouped by therapy.
    homeProgram: async (childId, week) => {
      const c = myChild(childId);
      const now = today();
      const start = weekStart(week || now);
      if (start > weekStart(now) || start < addDays(weekStart(now), -7 * MAX_WEEKS_BACK)) {
        throw badRequest(`Pick a week from the last ${MAX_WEEKS_BACK} weeks.`);
      }
      const range = { start, end: addDays(start, 6), today: now };
      const goals = homeGoals(c.id);
      const order = [...new Set([...c.therapies, ...goals.map((g) => g.therapy)])];
      return {
        week: range,
        therapies: order
          .map((therapy) => {
            const mine = goals
              .filter((g) => g.therapy === therapy)
              .sort((a, b) => (b.updatedOn ?? '').localeCompare(a.updatedOn ?? ''));
            if (!mine.length) return null;
            const therapistId = db.sessions.find((s) => s.childId === c.id && s.therapy === therapy)?.therapistId;
            return {
              therapy,
              therapistName: staffName(therapistId),
              goals: mine.map((g) => {
                const logFrom = [addDays(now, -LOG_WINDOW_DAYS), g.startDate].filter(Boolean).sort().at(-1);
                return {
                  goalId: g.id,
                  description: g.description,
                  instructions: g.homeInstructions,
                  changedAt: g.homeChangedAt ?? null,
                  target: g.homeTarget,
                  progress: progressFor(g, range),
                  logFrom,
                  canLog: logFrom <= range.end && now >= range.start,
                  logs: logsOf(g.id)
                    .filter((l) => l.date >= range.start && l.date <= range.end)
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map(logDto),
                };
              }),
            };
          })
          .filter(Boolean),
      };
    },

    // H2. Add or change the log for one day (upsert; the real API answers 201 or 200 with this body).
    logPractice: async (goalId, date, { result = null, note = null } = {}) => {
      const g = loggableGoal(goalId);
      checkLogDate(g, date);
      if (![null, 'easy', 'tried', 'hard'].includes(result ?? null)) throw badRequest('Choose easy, tried or hard.');
      const text = typeof note === 'string' ? note.trim() : '';
      if (text.length > 300) throw badRequest('Notes can be up to 300 characters.');
      let log = homePracticeLogs.find((l) => l.goalId === g.id && l.date === date);
      if (!log) {
        log = { goalId: g.id, childId: g.childId, date };
        homePracticeLogs.push(log);
      }
      Object.assign(log, { result: result ?? null, note: text || null, caregiverId: user.id, updatedAt: new Date().toISOString() });
      const range = periodRange(date, g.homeTarget.period);
      return { log: logDto(log), progress: { ...range, done: doneIn(g.id, range) } };
    },

    // H3. Remove the log for one day. 404 when there is none.
    removePractice: async (goalId, date) => {
      const g = loggableGoal(goalId);
      checkLogDate(g, date);
      const index = homePracticeLogs.findIndex((l) => l.goalId === g.id && l.date === date);
      if (index < 0) throw notFound();
      homePracticeLogs.splice(index, 1);
    },

    fees: async (childId, year) => {
      const fees = childFees(myChild(childId).id);
      const thisYear = new Date().getFullYear();
      const picked = Number(year) || thisYear;
      const due = fees.filter(isDue);
      const rows = fees.filter((f) => feeYear(f) === picked).sort(feeOrder).map(feeDto);
      return {
        year: picked,
        availableYears: [...new Set([thisYear, ...fees.map(feeYear)])].sort((a, b) => b - a),
        due: {
          items: due.sort(feeOrder).map(feeDto),
          totalAmount: due.reduce((sum, f) => sum + f.amount, 0),
          earliestDueDate: due.map((f) => f.dueDate).sort()[0] ?? null,
          isOverdue: due.some((f) => feeStatus(f) === 'Overdue'),
        },
        yearTotals: {
          paid: rows.filter((f) => f.status === 'Paid').reduce((sum, f) => sum + f.amount, 0),
          pending: rows.filter((f) => f.status !== 'Paid').reduce((sum, f) => sum + f.amount, 0),
        },
        monthlyPackagePerTherapy: feePlan.perTherapyMonthly ?? null,
        items: rows,
      };
    },

    reports: async (childId) => ({
      items: sharedReports(myChild(childId).id).map((r) => ({
        reportId: r.id,
        title: r.title,
        type: r.type,
        therapy: r.therapy ?? null,
        sharedOn: r.generatedOn,
        sharedByName: staffName(r.generatedBy),
        version: r.version ?? 1,
        updating: Boolean(r.updating),
        summary: r.summary ?? null,
      })),
    }),

    // Demo reports have no PDF.
    reportPdf: async (childId) => {
      myChild(childId);
      throw conflict('REPORT_PDF_NOT_READY', 'PDFs are not available in the demo.');
    },

    feed: async ({ category = 'all', topic, q, page = 1, pageSize = 20 } = {}) => {
      const all = livePosts();
      const filtered = category !== 'all' || Boolean(topic) || Boolean(q);
      let list = all;
      if (category === 'saved') list = list.filter((p) => stateFor(p.id).saved);
      else if (CATEGORY_TYPES[category]) list = list.filter((p) => CATEGORY_TYPES[category].includes(p.type));
      if (topic) list = list.filter((p) => (p.topics ?? []).some((t) => t.toLowerCase() === topic.toLowerCase()));
      if (q) {
        const words = q.trim().toLowerCase();
        list = list.filter((p) => [p.title, p.excerpt, ...(p.topics ?? [])].join(' ').toLowerCase().includes(words));
      }
      // Unfiltered: pinned notices sit in the sidebar, and the newest featured post goes on top.
      let featured = null;
      if (!filtered) {
        list = list.filter((p) => !(p.type === 'notice' && p.pinned));
        featured = list.find((p) => p.featured) ?? null;
        list = list.filter((p) => p !== featured);
      }
      return {
        featured: featured ? postCard(featured) : null,
        ...paged(list.map(postCard), page, pageSize),
        hasSaved: all.some((p) => stateFor(p.id).saved),
      };
    },

    feedSidebar: async () => {
      const posts = livePosts();
      const counts = new Map();
      posts.forEach((p) => (p.topics ?? []).forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
      return {
        pinnedNotices: posts
          .filter((p) => p.type === 'notice' && p.pinned)
          .map((p) => ({ postId: p.id, title: p.title, publishedOn: p.publishedOn, branchId: p.branchId })),
        upcomingEvents: posts
          .filter((p) => p.type === 'event' && p.event && p.event.date >= today())
          .sort((a, b) => a.event.date.localeCompare(b.event.date))
          .slice(0, 3)
          .map((p) => ({ postId: p.id, title: p.title, event: p.event, going: Boolean(stateFor(p.id).going) })),
        popularTopics: [...counts.entries()]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .slice(0, 20)
          .map(([t, count]) => ({ topic: t, count })),
      };
    },

    post: async (postId) => {
      const p = visiblePost(postId);
      // `body` (older block format) only exists in demo posts; real posts use `bodyDoc`.
      return { ...postCard(p), bodyDoc: p.bodyDoc ?? null, body: p.body ?? null, video: p.video ?? null, commentsEnabled: Boolean(p.commentsEnabled) };
    },

    setReaction: async (postId, flag) => {
      const p = visiblePost(postId);
      if (!['helpful', 'thanks', 'saved', 'going'].includes(flag)) throw badRequest('Unknown reaction.');
      if (flag === 'going' && p.type !== 'event') throw badRequest("Only events have \"I'm going\".");
      if (flag === 'going' && p.event?.date < today()) throw conflict('EVENT_ENDED', 'This event has ended.');
      const state = stateFor(p.id);
      if (state[flag]) throw conflict('ALREADY_SET', 'This is already set.');
      state[flag] = true;
      if (flag in p.reactions) p.reactions[flag] += 1;
      return { postId: p.id, reactions: { helpful: p.reactions.helpful, thanks: p.reactions.thanks }, mine: mine(p.id) };
    },

    removeReaction: async (postId, flag) => {
      const p = visiblePost(postId);
      const state = stateFor(p.id);
      if (!state[flag]) throw notFound();
      state[flag] = false;
      if (flag in p.reactions) p.reactions[flag] = Math.max(0, p.reactions[flag] - 1);
      return null;
    },

    notifications: async ({ filter = 'all', page = 1, pageSize = 20 } = {}) => {
      const mineNow = community.notifications
        .filter((n) => n.caregiverId === user.id && new Date(n.at) <= new Date())
        .sort((a, b) => b.at.localeCompare(a.at));
      let list = mineNow;
      if (filter === 'unread') list = list.filter((n) => !n.read);
      else if (NOTIFICATION_GROUPS[filter]) list = list.filter((n) => NOTIFICATION_GROUPS[filter].includes(n.kind));
      return {
        ...paged(
          list.map((n) => ({
            notificationId: n.id, kind: n.kind, therapy: n.therapy ?? null, title: n.title, text: n.text ?? null,
            at: n.at, read: Boolean(n.read), link: n.link, action: n.action ?? null,
          })),
          page,
          pageSize,
        ),
        unreadCount: mineNow.filter((n) => !n.read).length,
      };
    },

    unreadCount: async () => ({
      unreadCount: community.notifications.filter((n) => n.caregiverId === user.id && !n.read && new Date(n.at) <= new Date()).length,
    }),

    markNotificationRead: async (notificationId) => {
      const n = community.notifications.find((x) => x.id === String(notificationId) && x.caregiverId === user.id);
      if (!n) throw notFound();
      n.read = true;
      return null;
    },

    markAllNotificationsRead: async () => {
      community.notifications.forEach((n) => {
        if (n.caregiverId === user.id) n.read = true;
      });
      return null;
    },

    comments: async (postId, { page = 1, pageSize = 50 } = {}) => {
      const p = visiblePost(postId);
      const list = visibleComments(p.id);
      const oldestFirst = (a, b) => a.at.localeCompare(b.at);
      const top = list
        .filter((c) => !c.parentId)
        .sort(oldestFirst)
        .map((c) => commentDto(c, list.filter((r) => r.parentId === c.id).sort(oldestFirst).map((r) => commentDto(r))));
      return paged(top, page, pageSize);
    },

    addComment: async (postId, text, parentCommentId = null) => {
      const p = visiblePost(postId);
      if (!p.commentsEnabled) throw conflict('COMMENTS_OFF', 'Comments are turned off for this post.');
      const body = typeof text === 'string' ? text.trim() : '';
      if (!body) throw badRequest('Please write a comment first.');
      if (body.length > 1000) throw badRequest('Comments can be up to 1000 characters.');
      if (parentCommentId) {
        const parent = community.comments.find((c) => c.id === String(parentCommentId));
        if (!parent || parent.postId !== p.id || parent.parentId || parent.status !== 'approved') throw badRequest('You can only reply to a comment on this post.');
      }
      const [first, last = ''] = user.name.split(' ');
      const comment = {
        id: `cm${Date.now()}`, postId: p.id, parentId: parentCommentId ? String(parentCommentId) : null, text: body,
        at: new Date().toISOString(), likes: 0, status: p.reviewComments === false ? 'approved' : 'pending',
        author: { kind: 'parent', name: `${first}${last ? ` ${last[0]}.` : ''}`, caregiverId: user.id },
      };
      community.comments.push(comment);
      return commentDto(comment);
    },

    likeComment: async (commentId) => {
      const comment = likeable(commentId);
      if (!likedSet().has(comment.id)) {
        likedSet().add(comment.id);
        comment.likes += 1;
      }
      return { commentId: comment.id, likes: comment.likes, likedByMe: true };
    },

    unlikeComment: async (commentId) => {
      const comment = likeable(commentId);
      if (likedSet().delete(comment.id)) comment.likes -= 1;
      return { commentId: comment.id, likes: comment.likes, likedByMe: false };
    },
  };
}
