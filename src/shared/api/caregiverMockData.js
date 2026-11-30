// Demo data for the caregiver (parent) portal, read by demoApi.js for the dev demo sign-in only.
// Adds one demo family to the shared mock records (children, sessions, goals, fees, reports),
// so staff portals see the same child. The family is at mock branch b1, which stands for a
// branch staff member's own branch (see linkMockRecords), so staff and parent demos line up. Dates are relative to today, so "Coming up" and
// "Due soon" always look current.
import { assessments, children, fees, goals, reports, sessions, users } from '@/shared/api/mockData';
import { atDay, dayOffset, monthStart } from '@/shared/api/mockDates';

const monthName = (months) => monthStart(months).toLocaleDateString('en-IN', { month: 'long' });
const monthShort = (months) => monthStart(months).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

// Demo parent account (dev builds only, see authStore): mobile 98220 30303, code 1234.
// Linked to children through child.caregiverIds.
export const caregivers = [
  { id: 'p1', name: 'Sunita Patil', mobile: '9822030303' },
];

// Shown on the parent Fees page. One monthly package per therapy.
export const feePlan = { perTherapyMonthly: 1500 };

// Days a centre is shut; parents see them next to their upcoming sessions.
export const centreClosures = [
  { branchId: 'b1', date: dayOffset(2), reason: 'Centre closed for staff training' },
];

users.push(
  { id: 'u13', name: 'Kavita Rao', role: 'speech', branchId: 'b1', phone: '98220 13131', joinedOn: '2022-01-10' },
  { id: 'u14', name: 'Rohan Desai', role: 'ot', branchId: 'b1', phone: '98220 14141', joinedOn: '2023-05-02' },
  { id: 'u15', name: 'Neha Kulkarni', role: 'special_educator', branchId: 'b1', phone: '98220 15151', joinedOn: '2024-02-19' },
);

children.push(
  {
    id: 'c10', name: 'Aarav Patil', age: 6, gender: 'Male', concern: 'Speech and fine motor delay', branchId: 'b1',
    status: 'In Therapy', therapies: ['speech', 'ot', 'special_educator'], parentName: 'Sunita Patil', phone: '98220 30303',
    registeredOn: dayOffset(-240), caregiverIds: ['p1'],
    nextReview: {
      title: '3-month review',
      date: dayOffset(64),
      note: "You'll meet the care team to look at progress and agree on new goals together.",
    },
  },
  {
    id: 'c11', name: 'Myra Patil', age: 3, gender: 'Female', concern: 'Speech Delay', branchId: 'b1',
    status: 'Assessment Pending', therapies: [], parentName: 'Sunita Patil', phone: '98220 30303',
    registeredOn: dayOffset(-4), caregiverIds: ['p1'],
  },
);

assessments.push(
  { id: 'a101', childId: 'c10', type: 'Initial Assessment', psychologistId: 'u9', date: dayOffset(-229), status: 'Completed', recommendations: ['speech', 'ot', 'special_educator'], notes: 'Expressive language and fine motor delays.' },
  { id: 'a102', childId: 'c11', type: 'Initial Assessment', psychologistId: 'u9', date: dayOffset(6), status: 'Scheduled', recommendations: [], notes: '' },
);

// Session reports a parent reads: what was done, how it went, and one thing to try at home.
const REPORT_NOTES = {
  speech: [
    ['Practised asking for toys with 2-word phrases ("more ball", "open box"). Named 8 new picture cards.', 'Happy and engaged', 'At bath time, pause and wait for Aarav to ask for each toy.'],
    ['Turn-taking games with a ball and naming animals in a picture book.', 'Chatty and confident', 'Name things you see on the way to school and let him repeat.'],
    ['Copied simple sounds and words during a song routine.', 'Needed a few breaks', 'Sing one favourite song slowly and pause before the last word.'],
  ],
  ot: [
    ['Pegboard and play-dough for hand strength. Calming swing routine at the end of the session.', 'Tired at the start, settled well', '10 minutes of play-dough before dinner.'],
    ['Threading big beads and tearing paper for a collage.', 'Focused and calm', 'Let him tear old newspaper into strips while you cook.'],
    ['Messy play with sand and rice, then a short obstacle course.', 'Enjoyed messy play', 'Let him help knead dough or mix rice with his hands.'],
  ],
  special_educator: [
    ['Sat for a 5-minute story and matched picture cards to the story.', 'Listened well', 'Read one picture book at bedtime; let him turn the pages.'],
    ['Sorting by colour and size; counted up to 10 with blocks.', 'Curious and busy', 'Sort socks or spoons together and count them.'],
  ],
};
const THERAPIST_FOR = { speech: 'u13', ot: 'u14', special_educator: 'u15' };
const TIME_FOR = { speech: '10:00', ot: '16:00', special_educator: '11:00' };

const PAST = [
  [-1, 'speech'], [-3, 'ot'], [-5, 'special_educator', 'Missed'], [-8, 'speech'], [-10, 'ot'], [-12, 'special_educator'],
  [-15, 'speech'], [-17, 'ot'], [-19, 'special_educator'], [-22, 'speech'], [-24, 'ot'], [-26, 'special_educator'],
  [-29, 'speech'], [-31, 'ot'],
];
const UPCOMING = [[1, 'special_educator'], [4, 'ot'], [7, 'speech'], [8, 'special_educator'], [11, 'ot']];

const noteIndex = { speech: 0, ot: 0, special_educator: 0 };
PAST.forEach(([offset, therapy, status = 'Completed'], i) => {
  const list = REPORT_NOTES[therapy];
  const [notes, mood, homeActivity] = status === 'Completed' ? list[noteIndex[therapy]++ % list.length] : ['', '', ''];
  sessions.push({
    id: `s1${String(i).padStart(2, '0')}`, childId: 'c10', therapy, therapistId: THERAPIST_FOR[therapy],
    date: dayOffset(offset), time: TIME_FOR[therapy], durationMin: 45, status, notes, mood, homeActivity,
  });
});
UPCOMING.forEach(([offset, therapy], i) => {
  sessions.push({
    id: `s2${String(i).padStart(2, '0')}`, childId: 'c10', therapy, therapistId: THERAPIST_FOR[therapy],
    date: dayOffset(offset), time: TIME_FOR[therapy], durationMin: 45, status: 'Scheduled', notes: '',
  });
});

// `trend` is what parents see: on_track | almost | needs_practice | achieved. Staff pages ignore it.
// `practiceAt`: Session (worked on at the centre) or Home (the home program). A Home goal has one
// instructions box and a target of N times per Week | Month | Quarter (goals spec §3.2).
goals.push(
  {
    id: 'g101', childId: 'c10', therapy: 'speech', description: 'Use 2-word phrases to ask for things', targetDate: dayOffset(44), progress: 66, status: 'Active', trend: 'on_track', startDate: dayOffset(-60), updatedOn: dayOffset(-1), updatedBy: 'u13',
    practiceAt: 'Home', homeTarget: { count: 5, period: 'Week' }, homeChangedAt: atDay(-2, '10:00'),
    homeInstructions: 'At snack time, hold up two snacks Aarav likes.\nWait 5 seconds and look at him.\nGive the snack when he says two words, like "want apple" or "more juice".\nIf he points instead, say the two words for him and wait again.',
  },
  { id: 'g102', childId: 'c10', therapy: 'speech', description: 'Name 20 everyday objects', targetDate: dayOffset(13), progress: 66, status: 'Active', trend: 'almost', startDate: dayOffset(-60), updatedOn: dayOffset(-8), updatedBy: 'u13', practiceAt: 'Session' },
  {
    id: 'g103', childId: 'c10', therapy: 'ot', description: 'Hold a crayon with a tripod grasp', targetDate: dayOffset(75), progress: 33, status: 'Active', trend: 'needs_practice', startDate: dayOffset(-45), updatedOn: dayOffset(-3), updatedBy: 'u14',
    practiceAt: 'Home', homeTarget: { count: 12, period: 'Month' }, homeChangedAt: atDay(-30, '16:30'),
    homeInstructions: 'Give him short, chunky crayons or broken pieces, so his fingers have to pinch.\nDraw together for 5 to 10 minutes: circles, lines, or colouring a big picture.\nGently move his fingers back into a pinch if he makes a fist.',
  },
  {
    id: 'g104', childId: 'c10', therapy: 'ot', description: 'Stay calm during messy play for 5 minutes', targetDate: dayOffset(-10), progress: 100, status: 'Achieved', trend: 'achieved', achievedOn: dayOffset(-18), startDate: dayOffset(-120), updatedOn: dayOffset(-18), updatedBy: 'u14',
    practiceAt: 'Home', homeTarget: { count: 3, period: 'Week' }, homeChangedAt: atDay(-90, '16:30'),
    homeInstructions: 'Let him help knead dough or mix rice with his hands for a few minutes.',
  },
  {
    id: 'g105', childId: 'c10', therapy: 'special_educator', description: 'Sit and listen to a short story for 5 minutes', targetDate: dayOffset(59), progress: 33, status: 'Active', trend: 'on_track', startDate: dayOffset(-40), updatedOn: dayOffset(-5), updatedBy: 'u15',
    practiceAt: 'Home', homeTarget: { count: 3, period: 'Week' }, homeChangedAt: atDay(-12, '11:30'),
    homeInstructions: 'Read one picture book at bedtime. Let him turn the pages and point to the pictures.',
  },
  // On hold: hidden from the parent's Goals tab and home program. Its old practice log is kept.
  {
    id: 'g106', childId: 'c10', therapy: 'speech', description: 'Answer simple "what" questions', targetDate: dayOffset(90), progress: 0, status: 'On hold', startDate: dayOffset(-30), updatedOn: dayOffset(-6), updatedBy: 'u13',
    practiceAt: 'Home', homeTarget: { count: 2, period: 'Week' }, homeChangedAt: atDay(-30, '10:00'),
    homeInstructions: 'Ask "what is this?" about one toy at play time and wait for an answer.',
  },
);

// Practice the demo parent logged for Home goals (home program spec §3). One per goal per day.
const LOGGED = [
  ['g101', -1, 'easy', null], ['g101', -2, 'hard', 'He was tired after school.'], ['g101', -4, 'tried', null],
  ['g101', -7, 'easy', 'Said "more juice" on his own!'], ['g101', -8, 'easy', null], ['g101', -10, 'tried', null], ['g101', -14, 'easy', null],
  ['g103', -2, 'tried', null], ['g103', -5, 'hard', 'Kept going back to a fist grip.'], ['g103', -9, 'tried', null], ['g103', -20, 'easy', null],
  ['g105', -3, 'easy', 'Listened to the whole book.'], ['g105', -9, null, null],
  ['g106', -20, 'tried', null],
];
export const homePracticeLogs = LOGGED.map(([goalId, offset, result, note]) => ({
  goalId, childId: 'c10', date: dayOffset(offset), result, note, caregiverId: 'p1', updatedAt: atDay(offset, '19:30'),
}));

fees.push(
  { id: 'f101', childId: 'c10', description: `${monthName(0)} therapy package`, detail: `3 therapies · ${monthShort(0)}`, amount: 4500, dueDate: dayOffset(5), status: 'Pending', paidOn: null, receiptNo: null },
  { id: 'f102', childId: 'c10', description: `${monthName(-1)} therapy package`, detail: `3 therapies · ${monthShort(-1)}`, amount: 4500, dueDate: dayOffset(-20), status: 'Paid', paidOn: dayOffset(-15), receiptNo: 'R-1042' },
  { id: 'f103', childId: 'c10', description: '1-month review', detail: 'Kavita Rao, Rohan Desai', amount: 1500, dueDate: dayOffset(-20), status: 'Paid', paidOn: dayOffset(-20), receiptNo: 'R-1031' },
  { id: 'f104', childId: 'c10', description: `${monthName(-2)} therapy package`, detail: `3 therapies · ${monthShort(-2)}`, amount: 4500, dueDate: dayOffset(-50), status: 'Paid', paidOn: dayOffset(-45), receiptNo: 'R-0987' },
  { id: 'f105', childId: 'c10', description: `${monthName(-3)} therapy package`, detail: `2 therapies · ${monthShort(-3)}`, amount: 3000, dueDate: dayOffset(-80), status: 'Paid', paidOn: dayOffset(-74), receiptNo: 'R-0911' },
  { id: 'f106', childId: 'c10', description: 'Comprehensive assessment', detail: 'Dr. Arjun Bhatt', amount: 3500, dueDate: dayOffset(-229), status: 'Paid', paidOn: dayOffset(-229), receiptNo: 'R-0412' },
  { id: 'f107', childId: 'c11', description: 'Initial assessment fee', detail: 'Dr. Arjun Bhatt', amount: 3500, dueDate: dayOffset(6), status: 'Pending', paidOn: null, receiptNo: null },
);

// Child reports shared with the family. `updating` = the care team is preparing a newer version.
reports.push(
  { id: 'r101', title: '1-month review', type: 'Progress Report', childId: 'c10', branchId: 'b1', generatedOn: dayOffset(-20), generatedBy: 'u13', therapy: 'speech', sharedWithFamily: true, version: 1, summary: 'Aarav has settled into his routine and joins all three therapies. He now uses 2-word phrases for favourite toys and can stay with short messy play.' },
  { id: 'r102', title: 'Comprehensive assessment', type: 'Assessment Report', childId: 'c10', branchId: 'b1', generatedOn: dayOffset(-229), generatedBy: 'u9', therapy: null, sharedWithFamily: true, version: 2, summary: 'Overall development, play and communication assessed. Recommended speech therapy, occupational therapy and special education.' },
  { id: 'r103', title: 'Speech assessment', type: 'Assessment Report', childId: 'c10', branchId: 'b1', generatedOn: dayOffset(-237), generatedBy: 'u13', therapy: 'speech', sharedWithFamily: true, version: 1, summary: 'Understands simple instructions and uses single words to ask for things. Goal: 2-word phrases within three months.' },
  { id: 'r104', title: 'Occupational assessment', type: 'Assessment Report', childId: 'c10', branchId: 'b1', generatedOn: dayOffset(-237), generatedBy: 'u14', therapy: 'ot', sharedWithFamily: true, version: 1, updating: true, summary: 'Hand strength and grasp are below age level, and he is sensitive to messy textures. Weekly OT recommended.' },
);
