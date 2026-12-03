import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/shared/auth/useAuth';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '@/shared/api/dataService';
import { useMyChildren } from '@/shared/store/childrenStore';
import { usePagedList } from '@/shared/hooks/usePagedList';
import { Button, EmptyState, LoadError, Loading } from '@/shared/components';
import {
  BellIcon, CalendarDayIcon, CheckAllIcon, CommentIcon, FileIcon, HeartIcon, HomeIcon, NewspaperIcon, PinIcon, RupeeIcon,
} from '@/shared/components/icons';
import { daysFromToday, localDay, shortStamp } from '@/shared/lib/dateLabels';
import { firstName, toneClass } from '@/shared/lib/therapy';
import { useNotificationStore } from '../notificationStore';
import '../notifications.css';

const PAGE_SIZE = 20;

// Icon and colour for each kind of notification. The API does the filtering (N1 ?filter=).
const KINDS = {
  session_report: { icon: FileIcon },
  child_report: { icon: FileIcon, tone: 'tone--speech' },
  home_program: { icon: HomeIcon, tone: 'tone--speech' },
  fee: { icon: RupeeIcon, tone: 'tone--notice' },
  reply: { icon: CommentIcon, tone: 'tone--speech' },
  article: { icon: NewspaperIcon, tone: 'tone--special_educator' },
  story: { icon: HeartIcon, tone: 'tone--special_educator' },
  event: { icon: CalendarDayIcon, tone: 'tone--pt' },
  notice: { icon: PinIcon, tone: 'tone--notice' },
};
const kindOf = (n) => KINDS[n.kind] ?? { icon: BellIcon, tone: 'tone--speech' };

const sections = (items) => {
  const day = (n) => daysFromToday(localDay(n.at));
  return [
    { title: 'Today', items: items.filter((n) => day(n) >= 0) },
    { title: 'Last 7 days', items: items.filter((n) => day(n) < 0 && day(n) > -7) },
    { title: 'Earlier', items: items.filter((n) => day(n) <= -7) },
  ].filter((s) => s.items.length);
};

function Item({ n, onOpen }) {
  const { icon: Icon, tone } = kindOf(n);
  return (
    <li className={`nt-item ${n.read ? '' : 'nt-item--unread'}`}>
      <span className={`nt-item__icon ${n.therapy ? toneClass(n.therapy) : tone}`} aria-hidden="true">
        <Icon size={18} />
      </span>
      <div className="nt-item__body">
        <button type="button" className="nt-item__title" onClick={() => onOpen(n)}>
          {n.title}
          {!n.read && <span className="sr-only"> (unread)</span>}
        </button>
        {n.text && <p className="nt-item__text">{n.text}</p>}
        {n.action && (
          <Button size="sm" className="nt-item__action" onClick={() => onOpen(n)} tabIndex={-1} aria-hidden="true">
            {n.action}
          </Button>
        )}
      </div>
      <div className="nt-item__side">
        <time dateTime={n.at}>{shortStamp(n.at)}</time>
        {!n.read && <span className="nt-item__dot" aria-hidden="true" />}
      </div>
    </li>
  );
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { children } = useMyChildren();
  const unread = useNotificationStore((s) => s.unreadCount);
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);
  const decrement = useNotificationStore((s) => s.decrement);
  const [filter, setFilter] = useState('all');
  const [actionError, setActionError] = useState('');

  const list = usePagedList((page) => getNotifications(user, { filter, page, pageSize: PAGE_SIZE }), [user, filter]);

  // Every list answer carries the current unread count: keep the nav badge in step.
  useEffect(() => {
    if (list.last) setUnreadCount(list.last.unreadCount);
  }, [list.last, setUnreadCount]);

  const childNames = children.map((c) => firstName(c.name));
  const about = childNames.length ? childNames.join(' and ') : 'your child';
  const filters = [
    { key: 'all', label: 'All' },
    { key: 'unread', label: unread ? `Unread · ${unread}` : 'Unread' },
    { key: 'child', label: 'My child' },
    { key: 'community', label: 'Community' },
    { key: 'notices', label: 'Centre notices' },
  ];

  // Opening a notification marks it read; a failed mark doesn't stop the parent getting there.
  const open = (n) => {
    if (!n.read) {
      list.update((x) => (x.id === n.id ? { ...x, read: true } : x));
      decrement();
      markNotificationRead(user, n.id).catch(() => {});
    }
    navigate(n.link);
  };

  const markAll = async () => {
    setActionError('');
    try {
      await markAllNotificationsRead(user);
      list.update((x) => ({ ...x, read: true }));
      setUnreadCount(0);
    } catch (err) {
      setActionError(err.message);
    }
  };

  let content;
  if (list.status === 'loading') {
    content = <Loading label="Loading notifications…" />;
  } else if (list.status === 'error') {
    content = <LoadError error={list.error} onRetry={list.reload} />;
  } else if (list.items.length === 0 && filter === 'all') {
    content = (
      <EmptyState icon={BellIcon} title="No notifications yet">
        We&apos;ll let you know here when a new report, post or reminder is shared with you.
      </EmptyState>
    );
  } else if (list.items.length === 0) {
    content = (
      <EmptyState
        icon={CheckAllIcon}
        title={filter === 'unread' ? "You're all caught up" : 'Nothing here'}
        action={<Button variant="secondary" size="sm" onClick={() => setFilter('all')}>Show all</Button>}
      >
        {filter === 'unread' ? 'You have read every notification.' : 'No notifications of this kind yet.'}
      </EmptyState>
    );
  } else {
    content = (
      <>
        {sections(list.items).map((s) => (
          <section key={s.title} className="nt-group" aria-labelledby={`nt-${s.title}`}>
            <h2 id={`nt-${s.title}`} className="nt-group__title">{s.title}</h2>
            <ul className="nt-list">
              {s.items.map((n) => <Item key={n.id} n={n} onOpen={open} />)}
            </ul>
          </section>
        ))}
        {list.moreError && <p className="form-error" role="alert">{list.moreError.message}</p>}
        {list.hasMore && (
          <Button variant="secondary" className="mc-more" onClick={list.loadMore} disabled={list.status === 'more'}>
            {list.status === 'more' ? 'Loading…' : 'Show older notifications'}
          </Button>
        )}
      </>
    );
  }

  return (
    <div className="cg-container nt">
      <header className="nt-head">
        <div>
          <h1 className="nt-head__title">Notifications</h1>
          <p className="nt-head__sub">
            {unread ? `${unread} unread · ` : ''}Updates about {about} and from the Ummeed community
          </p>
        </div>
        {unread > 0 && (
          <button type="button" className="nt-head__mark" onClick={markAll}>
            <CheckAllIcon size={16} /> Mark all as read
          </button>
        )}
      </header>
      {actionError && <p className="form-error" role="alert">{actionError}</p>}

      <div className="cg-chips" role="group" aria-label="Show">
        {filters.map((f) => (
          <button key={f.key} type="button" className="cg-chip" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      {content}
    </div>
  );
}
