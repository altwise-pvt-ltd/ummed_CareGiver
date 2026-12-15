import { shortDate } from '@/shared/lib/dateLabels';
import { initials } from '@/shared/lib/format';
import {
  BellIcon, CalendarDayIcon, HeartIcon, LightbulbIcon, NewspaperIcon, VideoIcon,
} from '@/shared/components/icons';

export const FEED_PATH = '/feed';

// How each post type is labelled, coloured (tone--* class) and filtered.
export const POST_TYPES = {
  article: { label: 'Article', category: 'articles', tone: 'tone--speech', icon: NewspaperIcon },
  video: { label: 'Video', category: 'articles', tone: 'tone--speech', icon: VideoIcon },
  tip: { label: 'Therapy tips', category: 'tips', tone: 'tone--ot', icon: LightbulbIcon },
  event: { label: 'Event', category: 'events', tone: 'tone--pt', icon: CalendarDayIcon },
  notice: { label: 'Notice', category: 'notices', tone: 'tone--notice', icon: BellIcon },
  story: { label: 'Parent story', category: 'stories', tone: 'tone--special_educator', icon: HeartIcon },
};
const FALLBACK_TYPE = POST_TYPES.article;
export const postType = (post) => POST_TYPES[post.type] ?? FALLBACK_TYPE;

// `key` is the F1 ?category= value, kept in the feed URL as ?category= too.
export const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'articles', label: 'Articles' },
  { key: 'tips', label: 'Therapy tips' },
  { key: 'events', label: 'Events' },
  { key: 'notices', label: 'Notices' },
  { key: 'stories', label: 'Parent stories' },
];

/**
 * Whether a post or comment author is Ummeed staff, from the API's `author.kind` ('staff' | 'parent').
 * Only kind 'staff' counts: a missing or unknown kind is never shown as staff, so a parent's words
 * can't carry the staff label. Used for posts and comments alike.
 */
export const isStaffAuthor = (author) => author?.kind === 'staff';

// Who wrote a post, from the API's `author`: a staff member (name, role, centre) or a parent (stories).
export function postAuthor(post) {
  const author = post.author ?? {};
  const isStaff = isStaffAuthor(author);
  const name = author.name || (isStaff ? 'Ummeed team' : 'A parent');
  return {
    name,
    role: author.role ?? (isStaff ? '' : 'Parent'),
    initials: initials(name),
    centre: author.centre || (isStaff ? 'Ummeed' : 'Ummeed parent community'),
    isStaff,
  };
}

export const readingTime = (post) => {
  if (post.type === 'event' || post.type === 'notice') return postType(post).label;
  return `${post.readMin} min ${post.type === 'video' ? 'video' : 'read'}`;
};

// List byline: "Kavita Rao · 10 Nov · 6 min read" (events and notices name the centre instead).
export function postByline(post) {
  const author = postAuthor(post);
  const who = post.type === 'event' || post.type === 'notice' ? author.centre : author.name;
  return `${who} · ${shortDate(post.publishedOn)} · ${readingTime(post)}`;
}

export const postHref = (post) => `${FEED_PATH}/${post.id}`;
