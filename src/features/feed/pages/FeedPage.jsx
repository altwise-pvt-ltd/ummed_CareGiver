import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/shared/auth/useAuth';
import { getFeed, getFeedSidebar, togglePostFlag } from '@/shared/api/dataService';
import { SEARCH_MAX_LENGTH } from '@/shared/constants/features';
import { useAsync } from '@/shared/hooks/useAsync';
import { usePagedList } from '@/shared/hooks/usePagedList';
import { Button, CardError, EmptyState, LoadError, Loading } from '@/shared/components';
import { NewspaperIcon, SearchIcon, XIcon } from '@/shared/components/icons';
import { CATEGORIES } from '../lib/posts';
import { FeaturedPost, PostRow } from '../components/PostCards';
import { PinnedNotices, PopularTopics, UpcomingEvents, YourChildCards } from '../components/FeedRail';
import '../feed.css';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Parent feed: articles, videos, tips, events, notices and parent stories from Ummeed.
 * Filters live in the URL: ?category=events, ?topic=Speech, ?q=sleep (from the top bar search).
 * ?category= is the F1 category (plural: events, tips), not a post's `type` (event, tip).
 * Older links used ?type= for the same thing; it is still read.
 * The API filters and pages the list (F1); the side column comes from F2.
 */
export default function FeedPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [note, setNote] = useState('');
  const busy = useRef(new Set());

  const category = params.get('category') ?? params.get('type') ?? 'all';
  const topic = params.get('topic') ?? '';
  const query = params.get('q')?.trim().slice(0, SEARCH_MAX_LENGTH) ?? '';
  const filtered = category !== 'all' || Boolean(topic) || Boolean(query);

  const feed = usePagedList(
    (page) => getFeed({ category, topic, q: query, page }),
    [user, category, topic, query],
  );
  const sidebar = useAsync(() => getFeedSidebar(), [user]);

  const featured = feed.last?.featured ?? null;
  const rows = feed.items;

  const setFilter = (changes) => {
    const next = new URLSearchParams(params);
    if ('category' in changes) next.delete('type'); // the old name, replaced by ?category=
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (next.get('category') === 'all') next.delete('category');
    setParams(next);
  };
  const clearFilters = () => setFilter({ category: null, topic: null, q: null });

  const toggle = async (post, flag) => {
    const key = `${post.id}:${flag}`;
    if (busy.current.has(key)) return;
    busy.current.add(key);
    setNote('');
    try {
      const apply = await togglePostFlag(post, flag);
      feed.update(apply);
      feed.updateLast((last) => ({
        ...last,
        featured: apply(last.featured),
        // Saving a post shows the Saved chip; un-saving keeps it for this visit.
        hasSaved: last.hasSaved || (flag === 'saved' && !post.mine.saved),
      }));
    } catch (err) {
      setNote(err.message);
    } finally {
      busy.current.delete(key);
    }
  };

  const hasSaved = Boolean(feed.last?.hasSaved) || category === 'saved';
  const categories = hasSaved ? [...CATEGORIES, { key: 'saved', label: 'Saved' }] : CATEGORIES;
  const activeLabel = categories.find((c) => c.key === category)?.label ?? 'posts';

  let content;
  if (feed.status === 'loading') {
    content = <Loading label="Loading posts…" />;
  } else if (feed.status === 'error') {
    content = <LoadError error={feed.error} onRetry={feed.reload} />;
  } else if (rows.length === 0 && !featured) {
    content = filtered ? (
      <EmptyState
        icon={SearchIcon}
        title={query ? `No results for "${query}"` : `No ${category === 'all' ? 'posts' : activeLabel.toLowerCase()} match`}
        action={<Button variant="secondary" size="sm" onClick={clearFilters}>Clear filter</Button>}
      >
        Try another topic, or clear the filter.
      </EmptyState>
    ) : (
      <EmptyState icon={NewspaperIcon} title="Nothing here yet">
        Your centre will share articles, tips and events here soon.
      </EmptyState>
    );
  } else {
    content = (
      <>
        {featured && <FeaturedPost post={featured} onToggle={toggle} />}
        <div className="fd-list">
          {rows.map((p) => <PostRow key={p.id} post={p} onToggle={toggle} />)}
        </div>
        {feed.moreError && <p className="form-error" role="alert">{feed.moreError.message}</p>}
        {feed.hasMore && (
          <button type="button" className="fd-more" onClick={feed.loadMore} disabled={feed.status === 'more'}>
            {feed.status === 'more' ? 'Loading…' : 'Show more posts'}
          </button>
        )}
      </>
    );
  }

  return (
    <div className="cg-container fd-body">
      <div className="fd-main">
        <header className="fd-intro">
          <p className="fd-intro__hello">{greeting()}, {user.name.split(' ')[0]}</p>
          <h1 className="fd-intro__title">Stories, tips and news from Ummeed</h1>
        </header>

        <div className="cg-chips" role="group" aria-label="Show">
          {categories.map((c) => (
            <button
              key={c.key}
              type="button"
              className="cg-chip"
              aria-pressed={category === c.key}
              onClick={() => setFilter({ category: c.key })}
            >
              {c.label}
            </button>
          ))}
        </div>

        {(query || topic) && (
          <p className="fd-filters">
            {query && <>Results for <strong>&ldquo;{query}&rdquo;</strong></>}
            {query && topic && ' in '}
            {topic && <strong>#{topic}</strong>}
            <button type="button" className="fd-filters__clear" onClick={() => setFilter({ q: null, topic: null })}>
              <XIcon size={14} /> Clear
            </button>
          </p>
        )}

        {note && <p className="form-error" role="alert">{note}</p>}
        {content}
      </div>

      <aside className="fd-rail" aria-label="For you">
        <div className="fd-rail__child"><YourChildCards /></div>
        {sidebar.status === 'error' && !sidebar.data ? (
          <div className="fd-rail__notices"><CardError error={sidebar.error} onRetry={sidebar.reload} /></div>
        ) : (
          <>
            <div className="fd-rail__notices"><PinnedNotices notices={sidebar.data?.pinnedNotices ?? []} /></div>
            <div className="fd-rail__events"><UpcomingEvents events={sidebar.data?.upcomingEvents ?? []} /></div>
            <div className="fd-rail__topics">
              <PopularTopics
                topics={sidebar.data?.popularTopics ?? []}
                active={topic}
                onPick={(t) => setFilter({ topic: t })}
              />
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
