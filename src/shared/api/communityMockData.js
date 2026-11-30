// Demo data for the parent community (feed, posts, comments, notifications), read by demoApi.js.
// Real parents get this from the /api/caregiver endpoints. Kept in memory: resets on reload.
import { atDay, dayOffset, hoursAgo } from '@/shared/api/mockDates';
import { centreClosures } from '@/shared/api/caregiverMockData';

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`;
const closure = centreClosures[0];
const closureLabel = new Date(`${closure.date}T00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

/*
 * Post shape
 * type: article | video | tip | event | notice | story
 * branchId: null = every centre, otherwise only parents with a child at that centre
 * authorId: staff user id (byline "Kavita Rao, Speech Therapist"), or authorName for a parent story
 * body: blocks of { p | h | tip }
 * video: { youtubeId, title, duration }   event: { date, time, place }
 */
export const posts = [
  {
    id: 'p1', type: 'article', status: 'published', branchId: 'b1', authorId: 'u13', publishedOn: dayOffset(-7), readMin: 6,
    featured: true, topics: ['Speech'], commentsEnabled: true,
    title: '5 small ways to build speech at home, every day',
    excerpt: "You don't need special toys or long sessions. Our speech therapists share simple habits that fit into bath time, meals and the ride to school.",
    cover: img('photo-1603184618282-b5985c575b50'), coverAlt: 'A mother in a sari smiling as she talks with her toddler at home',
    reactions: { helpful: 124, thanks: 37 },
    body: [
      { p: 'Speech grows from everyday moments, not just therapy sessions. The more chances your child has to hear words and try them out, the faster they learn. Here are five habits that fit into the day you already have.' },
      { h: '1. Talk about what you are doing' },
      { p: 'While cooking or bathing, describe it in short sentences: "Water is warm." "Soap on hands." Your child hears the same words many times, linked to real things.' },
      { h: '2. Wait before you help' },
      { tip: 'Count to five in your head before handing over a toy or snack. That pause invites your child to ask, point or try a word.' },
      { h: '3. Offer two choices' },
      { p: 'Hold up two things, such as a banana and an apple, and name both. Wait for a look, a point or a word, then hand over the one they chose and say its name again.' },
      { h: '4. Sing the same songs' },
      { p: 'Repeat a few favourite songs every day. Pause before the last word of a line and let your child fill the gap.' },
      { h: '5. Read one short book every night' },
      { p: 'Pick picture books with one or two lines per page. Point to the pictures, name them, and let your child turn the pages.' },
    ],
  },
  {
    id: 'p2', type: 'video', status: 'published', branchId: 'b1', authorId: 'u14', publishedOn: dayOffset(-6), readMin: 6,
    topics: ['Sensory'], commentsEnabled: true,
    title: 'Sensory play at home: 6 easy activities (with video)',
    excerpt: 'Our OT team shows six low-cost activities with rice, water, dough and blankets that help children feel calm and focused.',
    cover: img('photo-1647687663833-fcc91fd99792'), coverAlt: 'A toddler playing with stacking rings and soft toys',
    // Demo id: not a real video, so the player shows its "not available" fallback.
    // Staff paste real YouTube links when they create posts (phase 3).
    video: { youtubeId: 'ummeed-demo-video', title: 'Sensory play at home – 6 easy activities | Ummeed OT', duration: '6:42' },
    reactions: { helpful: 64, thanks: 21 },
    body: [
      { p: 'Sensory play helps children make sense of touch, sound and movement. A few minutes a day can make dressing, eating and bath time easier.' },
      { h: '1. Rice tray treasure hunt' },
      { p: 'Hide small toys in a tray of dry rice and let your child find them with their hands.' },
      { h: '2. Blanket burrito' },
      { tip: 'Roll your child gently in a blanket for a firm, calming hug. Stop as soon as they ask.' },
      { p: 'Watch the video for all six activities, and how to tell when your child has had enough.' },
    ],
  },
  {
    id: 'p3', type: 'event', status: 'published', branchId: 'b1', authorId: 'u2', publishedOn: dayOffset(-9), readMin: 2,
    topics: ['Sensory'], commentsEnabled: true,
    title: 'Parent workshop: understanding sensory needs',
    excerpt: 'Join our OT team to learn why some children seek or avoid touch, sound and movement, and what helps at home.',
    cover: img('photo-1639979511572-ff346bc5b3b7'), coverAlt: 'A mother and father sitting close with their young daughter, all smiling',
    event: { date: dayOffset(5), time: '10:00', place: 'Mahalaxmi Centre, ground floor hall' },
    reactions: { helpful: 56, thanks: 9 },
    body: [
      { p: 'A 90-minute hands-on session for parents and caregivers. Bring your questions; children are welcome to join the play corner.' },
      { tip: 'Tap "I\'m going" so the team can plan seats and materials.' },
    ],
  },
  {
    id: 'p4', type: 'story', status: 'published', branchId: null, authorName: 'Anjali Shinde', publishedOn: dayOffset(-12), readMin: 4,
    topics: ['Speech'], commentsEnabled: true,
    title: '"The day Riya said \'Mumma\' for the first time"',
    excerpt: 'A parent from our Nagpur centre shares two years of small wins, hard days and what kept her going.',
    cover: img('photo-1589169011402-8b2cbd1ee593'), coverAlt: 'A mother holding her laughing daughter on the sofa',
    reactions: { helpful: 210, thanks: 88 },
    body: [
      { p: 'When Riya was two, she did not say a single word. I counted every sound she made and worried at night.' },
      { p: 'Therapy was slow at first. Some weeks nothing changed. Then one morning, while I was tying her shoes, she looked at me and said "Mumma".' },
      { tip: 'To every parent at the start: write down the small wins. On hard days, read them again.' },
    ],
  },
  {
    id: 'p5', type: 'tip', status: 'published', branchId: 'b1', authorId: 'u14', publishedOn: dayOffset(-16), readMin: 5,
    topics: ['Self-care'], commentsEnabled: true,
    title: 'Play-dough, pegs and puzzles: building hand strength',
    excerpt: 'Fun activities that help with holding a pencil, buttoning shirts and eating independently.',
    cover: img('photo-1539589390836-05b276e88b97'), coverAlt: 'A girl colouring a picture with a felt pen, holding it in a firm grip',
    reactions: { helpful: 88, thanks: 12 },
    body: [
      { p: 'Strong hands make everyday tasks easier. These games build strength without feeling like work.' },
      { h: 'Try this week' },
      { p: 'Squeeze and roll play-dough, clip clothes pegs onto a box, and do chunky puzzles together.' },
    ],
  },
  {
    id: 'p6', type: 'notice', status: 'published', branchId: 'b1', authorId: 'u2', publishedOn: dayOffset(-1), readMin: 1,
    pinned: true, topics: [], commentsEnabled: false,
    title: `${closure.reason.replace('Centre closed', 'Centre closed on ' + closureLabel)}`,
    excerpt: 'All sessions that day are moved. Your therapist will share a new time with you.',
    cover: null, reactions: { helpful: 14, thanks: 3 },
    body: [{ p: 'The centre will be closed for the whole day. All sessions that day are moved, and your therapist will share a new time with you.' }],
  },
  {
    id: 'p7', type: 'notice', status: 'published', branchId: 'b1', authorId: 'u2', publishedOn: dayOffset(-10), readMin: 1,
    pinned: true, topics: [], commentsEnabled: false,
    title: 'New parking entry from the back gate',
    excerpt: 'From next month, please use the back gate on Lane 3 for parking and drop-off.',
    cover: null, reactions: { helpful: 22, thanks: 2 },
    body: [{ p: 'From next month, please use the back gate on Lane 3 for parking and drop-off. The front gate stays open for walk-ins.' }],
  },
  {
    id: 'p8', type: 'event', status: 'published', branchId: null, authorId: 'u1', publishedOn: dayOffset(-3), readMin: 1,
    topics: [], commentsEnabled: true,
    title: 'Annual day rehearsal for parents',
    excerpt: 'An online walk-through of the annual day programme and how families can take part.',
    cover: null, event: { date: dayOffset(19), time: '16:00', place: 'Online (link shared on the day)' },
    reactions: { helpful: 18, thanks: 6 },
    body: [{ p: 'A short online meeting to walk through the annual day programme, costumes and timings.' }],
  },
  {
    id: 'p9', type: 'article', status: 'published', branchId: null, authorId: 'u9', publishedOn: dayOffset(-20), readMin: 5,
    topics: ['Sleep', 'Behaviour'], commentsEnabled: false,
    title: 'Bedtime routines that help children settle',
    excerpt: 'A calm, predictable hour before bed can make nights easier for the whole family.',
    cover: null, reactions: { helpful: 97, thanks: 30 },
    body: [
      { p: 'Children feel safer when they know what comes next. A simple picture chart for the bedtime routine helps.' },
      { tip: 'Keep screens off for the last hour before bed, and keep the order of steps the same every night.' },
    ],
  },
  {
    id: 'p10', type: 'article', status: 'published', branchId: null, authorId: 'u9', publishedOn: dayOffset(-24), readMin: 7,
    topics: ['Behaviour'], commentsEnabled: true,
    title: 'When meltdowns happen: staying calm together',
    excerpt: 'Why meltdowns are not tantrums, and what to do in the moment and afterwards.',
    cover: null, reactions: { helpful: 143, thanks: 51 },
    body: [{ p: 'A meltdown is a sign that your child is overwhelmed, not that they are being naughty. Keep your voice low, keep them safe, and talk about it later.' }],
  },
  {
    id: 'p11', type: 'tip', status: 'published', branchId: null, authorId: 'u14', publishedOn: dayOffset(-28), readMin: 4,
    topics: ['Feeding', 'School readiness'], commentsEnabled: true,
    title: 'Mealtimes without stress: 4 small changes',
    excerpt: 'Small changes to seating, portions and timing that make mealtimes calmer.',
    cover: null, reactions: { helpful: 61, thanks: 14 },
    body: [{ p: 'Sit together at the same time each day, offer small portions, and let your child touch and explore new food without pressure.' }],
  },
  {
    // Another centre's notice: parents at Mahalaxmi must not see it.
    id: 'p12', type: 'notice', status: 'published', branchId: 'b3', authorId: 'u11', publishedOn: dayOffset(-2), readMin: 1,
    pinned: true, topics: [], commentsEnabled: false,
    title: 'Dharampeth centre lift maintenance on Saturday',
    excerpt: 'Please use the stairs or ask the front desk for help.', cover: null, reactions: { helpful: 4, thanks: 0 },
    body: [{ p: 'Please use the stairs or ask the front desk for help.' }],
  },
];

/*
 * Comments. status: approved | pending (only its author sees it) | hidden (removed by the centre).
 * Parents are shown as "First L." for privacy. parentId = reply to another comment.
 */
export const comments = [
  { id: 'cm1', postId: 'p1', parentId: null, author: { kind: 'parent', name: 'Anjali S.' }, text: "The waiting tip really works. My daughter started saying 'more' at breakfast within a week!", at: hoursAgo(50), likes: 24, status: 'approved' },
  { id: 'cm2', postId: 'p1', parentId: 'cm1', author: { kind: 'staff', staffId: 'u13' }, text: "So happy to hear this, Anjali! Next, try waiting for 'more milk' – two words.", at: hoursAgo(26), likes: 11, status: 'approved' },
  { id: 'cm3', postId: 'p1', parentId: null, author: { kind: 'parent', name: 'Sunita P.', caregiverId: 'p1' }, text: 'Thank you! Should I do anything at home before bed?', at: hoursAgo(30), likes: 3, status: 'approved' },
  { id: 'cm4', postId: 'p1', parentId: 'cm3', author: { kind: 'staff', staffId: 'u13' }, text: 'Yes! Try the waiting game with bath toys, and read one short book together at bedtime.', at: hoursAgo(4), likes: 2, status: 'approved' },
  { id: 'cm5', postId: 'p1', parentId: null, author: { kind: 'parent', name: 'Mahesh P.' }, text: 'Does this work for children who use signs? My son signs more than he speaks.', at: hoursAgo(5), likes: 6, status: 'approved' },
  { id: 'cm6', postId: 'p1', parentId: null, author: { kind: 'parent', name: 'Rekha D.' }, text: '', at: hoursAgo(20), likes: 0, status: 'hidden' },
  { id: 'cm7', postId: 'p2', parentId: null, author: { kind: 'parent', name: 'Farah K.' }, text: 'The blanket burrito is now a bedtime favourite at our house.', at: hoursAgo(70), likes: 9, status: 'approved' },
  { id: 'cm8', postId: 'p4', parentId: null, author: { kind: 'parent', name: 'Priya N.' }, text: 'Crying reading this. Thank you for sharing, Anjali.', at: hoursAgo(200), likes: 31, status: 'approved' },
  { id: 'cm9', postId: 'p3', parentId: null, author: { kind: 'parent', name: 'Mahesh P.' }, text: 'Can grandparents attend too?', at: hoursAgo(90), likes: 2, status: 'approved' },
  { id: 'cm10', postId: 'p3', parentId: 'cm9', author: { kind: 'staff', staffId: 'u2' }, text: 'Of course! Everyone who cares for your child is welcome.', at: hoursAgo(80), likes: 4, status: 'approved' },
];

// Each parent's own reactions: helpful, thanks, saved, going (events). Keyed by caregiver id.
export const postState = {
  p1: { p1: { helpful: true }, p3: { going: true } },
};
// Comments each parent has liked. Keyed by caregiver id.
export const likedComments = { p1: new Set(['cm1']) };

/*
 * Notifications for each parent. kind decides the icon:
 * session_report | reply | notice | child_report | article | event | fee | story | home_program
 */
export const notifications = [
  { id: 'n9', caregiverId: 'p1', kind: 'home_program', therapy: 'speech', title: "Kavita updated Aarav's home program", text: 'New steps for "Use 2-word phrases to ask for things".', at: atDay(-2, '10:00'), read: false, link: '/my-child/home-program?child=c10', action: 'See home program' },
  { id: 'n1', caregiverId: 'p1', kind: 'reply', title: 'Kavita Rao replied to your comment', text: '"Yes! Try the waiting game with bath toys, and read one short book together at bedtime."', at: hoursAgo(4), read: false, link: '/feed/p1#comments' },
  { id: 'n2', caregiverId: 'p1', kind: 'notice', title: `Centre closed on ${closureLabel}`, text: 'All sessions that day are moved. Your therapist will share a new time.', at: hoursAgo(6), read: false, link: '/feed/p6' },
  { id: 'n3', caregiverId: 'p1', kind: 'session_report', therapy: 'speech', title: 'New session report from Speech Therapy', text: "Kavita Rao added notes and a home activity for Aarav's session.", at: atDay(-1, '11:40'), read: false, link: '/my-child?child=c10', action: 'View report' },
  { id: 'n4', caregiverId: 'p1', kind: 'event', title: 'Workshop reminder: Sensory needs', text: "Mahalaxmi Centre, 10:00 AM. You're going.", at: atDay(-1, '09:00'), read: true, link: '/feed/p3' },
  { id: 'n5', caregiverId: 'p1', kind: 'article', title: 'New article: 5 small ways to build speech at home', text: 'Kavita Rao · Speech Therapist', at: atDay(-7, '10:00'), read: true, link: '/feed/p1' },
  { id: 'n6', caregiverId: 'p1', kind: 'story', title: 'Parent story: "The day Riya said \'Mumma\'"', text: 'Shared by a parent from the Nagpur centre', at: atDay(-12, '18:00'), read: true, link: '/feed/p4' },
  { id: 'n7', caregiverId: 'p1', kind: 'fee', title: 'Fee receipt R-1042 is available', text: 'Payment of ₹4,500 received.', at: atDay(-15, '13:00'), read: true, link: '/my-child/fees?child=c10' },
  { id: 'n8', caregiverId: 'p1', kind: 'child_report', title: '1-month review report is ready', text: "The care team has shared Aarav's review. It's locked and can be read any time.", at: atDay(-20, '16:00'), read: true, link: '/my-child/reports?child=c10', action: 'Read report' },
];

// ---------- Staff-only posts (not visible to parents until published) ----------
// status: draft | scheduled | published | needs_fix | archived. publishAt = when a scheduled post goes live.
posts.push(
  {
    id: 'p13', type: 'event', status: 'scheduled', branchId: 'b1', authorId: 'u2', publishedOn: dayOffset(2), publishAt: atDay(2, '09:00'), updatedAt: hoursAgo(26), readMin: 1,
    topics: ['Behaviour'], commentsEnabled: true, reviewComments: true, notify: true,
    title: 'Parent support circle: managing big feelings',
    excerpt: 'An informal evening for parents to share what works at home, with our psychologist.',
    cover: null, event: { date: dayOffset(12), time: '17:30', place: 'Mahalaxmi Centre, first floor' },
    reactions: { helpful: 0, thanks: 0 },
    body: [{ p: 'Bring your questions and your experiences. Tea and snacks provided.' }],
  },
  {
    id: 'p14', type: 'video', status: 'needs_fix', branchId: 'b1', authorId: 'u14', publishedOn: dayOffset(-1), readMin: 8,
    topics: ['Self-care'], commentsEnabled: true, reviewComments: true, notify: true,
    title: 'Toilet training: a step-by-step video',
    excerpt: 'A gentle routine to start toilet training, with picture cards you can print.',
    issue: 'Video is private on YouTube',
    cover: null, video: { youtubeId: 'Ab3dE5fG7hI', title: 'Toilet training – step by step', captions: true, start: 0 },
    reactions: { helpful: 0, thanks: 0 },
    body: [{ p: 'Start when your child shows signs of being ready, and keep the routine the same every day.' }],
  },
  {
    id: 'p15', type: 'tip', status: 'draft', branchId: 'b1', authorId: 'u15', publishedOn: dayOffset(0), updatedAt: hoursAgo(2), readMin: 3,
    topics: ['Feeding'], commentsEnabled: true, reviewComments: true, notify: true,
    title: 'Healthy tiffin ideas for picky eaters',
    excerpt: 'Small, colourful tiffin ideas that children actually eat.',
    cover: null, reactions: { helpful: 0, thanks: 0 },
    body: [{ p: 'Offer one familiar food with one new food, in small portions.' }],
  },
  {
    id: 'p16', type: 'notice', status: 'archived', branchId: 'b1', authorId: 'u2', publishedOn: dayOffset(-60), readMin: 1,
    topics: [], commentsEnabled: false, reviewComments: true, notify: false,
    title: 'Diwali holidays: centre timings',
    excerpt: 'The centre was closed for three days over Diwali.', cover: null, reactions: { helpful: 31, thanks: 4 },
    body: [{ p: 'The centre was closed for three days over Diwali.' }],
  },
);

// Comments waiting for a staff member to approve or hide them.
comments.push(
  { id: 'cm11', postId: 'p2', parentId: null, author: { kind: 'parent', name: 'Parent (Mahalaxmi)' }, text: "My son's therapist told us he has ADHD and his medicine is making him sleepy in sessions. Is that normal?", at: hoursAgo(30), likes: 0, status: 'pending' },
  { id: 'cm12', postId: 'p1', parentId: null, author: { kind: 'parent', name: 'Rekha D.' }, text: 'Is there a printable version of these five ideas? I want to stick it on the fridge.', at: hoursAgo(20), likes: 0, status: 'pending' },
  { id: 'cm13', postId: 'p3', parentId: null, author: { kind: 'parent', name: 'Farah K.' }, text: 'Will the workshop be recorded for parents who work on Saturdays?', at: hoursAgo(9), likes: 0, status: 'pending' },
  { id: 'cm14', postId: 'p5', parentId: null, author: { kind: 'parent', name: 'Mahesh P.' }, text: 'We tried the peg game and it was a hit. Thank you!', at: hoursAgo(3), likes: 0, status: 'pending' },
);
