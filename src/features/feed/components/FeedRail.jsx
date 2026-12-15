import { Link } from 'react-router-dom';
import { useMyChildren } from '@/shared/store/childrenStore';
import { Loading } from '@/shared/components';
import {
  ArrowRightIcon, CalendarDayIcon, CheckIcon, FileIcon, HashIcon, PinIcon, RupeeIcon, TargetIcon,
} from '@/shared/components/icons';
import {
  clockTime, dayDate, dayOfMonth, daysFromToday, isWithinLastDays, monthAbbr, relativeDay, shortDate, upcomingDay,
} from '@/shared/lib/dateLabels';
import { formatCurrency, initials } from '@/shared/lib/format';
import { NEW_REPORT_DAYS } from '@/shared/constants/features';
import { firstName, therapyShort } from '@/shared/lib/therapy';
import { postHref } from '../lib/posts';
import { MY_CHILD_PATH } from '@/features/my-child';


// "Today", "Tomorrow", or "Fri 21 Nov".
const whenShort = (iso) => (daysFromToday(iso) <= 1 ? upcomingDay(iso) : `${upcomingDay(iso)} ${shortDate(iso)}`);

// One-line summary rows for a child, from the API's `glance`: new report, next session, fee due, goals.
function glanceRows(child, siblingsCount) {
  const { latestCompletedSession: latest, nextSession: next, nextAssessment: assessment, feesDue, goals } = child.glance;
  const search = siblingsCount > 1 ? `?child=${child.id}` : '';
  const rows = [];

  if (latest && isWithinLastDays(latest.date, NEW_REPORT_DAYS)) {
    rows.push({ icon: FileIcon, title: 'New session report', text: `${therapyShort(latest.therapy)} · ${relativeDay(latest.date)}`, to: `${MY_CHILD_PATH}${search}` });
  }
  if (next) {
    rows.push({ icon: CalendarDayIcon, title: 'Next session', text: `${therapyShort(next.therapy)} · ${whenShort(next.date)}, ${clockTime(next.time)}`, to: `${MY_CHILD_PATH}${search}` });
  } else if (assessment) {
    const when = assessment.time ? `${dayDate(assessment.date)}, ${clockTime(assessment.time)}` : dayDate(assessment.date);
    rows.push({ icon: CalendarDayIcon, title: 'Assessment', text: assessment.type ? `${when} · ${assessment.type}` : when, to: `${MY_CHILD_PATH}${search}` });
  }
  if (feesDue?.count > 0) {
    rows.push({ icon: RupeeIcon, title: 'Fee due', text: `${formatCurrency(feesDue.totalAmount)} by ${shortDate(feesDue.earliestDueDate)}`, to: `${MY_CHILD_PATH}/fees${search}` });
  }
  if (goals?.total > 0) {
    rows.push({ icon: TargetIcon, title: 'Goals', text: `${goals.onTrack} on track · ${goals.achieved} achieved`, to: `${MY_CHILD_PATH}/goals${search}` });
  }
  return { rows, href: `${MY_CHILD_PATH}${search}` };
}

function YourChildCard({ child, siblingsCount }) {
  const { rows, href } = glanceRows(child, siblingsCount);

  return (
    <section className="fd-child" aria-label={`${firstName(child.name)} at a glance`}>
      <div className="fd-child__who">
        <span className="fd-child__avatar" aria-hidden="true">{initials(child.name)}</span>
        <span>
          <strong>{child.name}</strong>
          <small>{child.centre?.name ?? ''}</small>
        </span>
      </div>
      {rows.length > 0 ? (
        <ul className="fd-child__glance">
          {rows.map(({ icon: Icon, title, text, to }) => (
            <li key={title}>
              <Link to={to}>
                <Icon size={16} />
                <span><strong>{title}</strong><small>{text}</small></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="fd-child__quiet"><CheckIcon size={16} /> Nothing new right now.</p>
      )}
      <Link to={href} className="fd-child__open">
        Open My Child <ArrowRightIcon size={16} />
      </Link>
    </section>
  );
}

// The feed works without these cards, so a failed load just leaves them out (My Child shows the error).
export function YourChildCards() {
  const { children, status } = useMyChildren();
  if (status === 'loading' && children.length === 0) return <Loading compact label="Loading your child…" />;
  return children.map((child) => <YourChildCard key={child.id} child={child} siblingsCount={children.length} />);
}

export function PinnedNotices({ notices }) {
  if (!notices.length) return null;
  return (
    <section className="cg-card">
      <h2 className="cg-card__title"><PinIcon size={18} /> Pinned notices</h2>
      <ul className="fd-notices">
        {notices.map((p) => (
          <li key={p.id}>
            <Link to={postHref(p)} className="fd-notice">
              <strong>{p.title}</strong>
              <small>Posted {shortDate(p.publishedOn)} · {p.branchId ? 'Your centre' : 'All centres'}</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function UpcomingEvents({ events }) {
  if (!events.length) return null;
  return (
    <section className="cg-card">
      <h2 className="cg-card__title"><CalendarDayIcon size={18} /> Upcoming events</h2>
      <ul className="fd-events">
        {events.map((p) => (
          <li key={p.id}>
            <Link to={postHref(p)} className="fd-event tone--pt">
              <span className="fd-event__date" aria-hidden="true">
                <strong>{dayOfMonth(p.event.date)}</strong>
                <small>{monthAbbr(p.event.date)}</small>
              </span>
              <span className="fd-event__text">
                <strong>{p.title}</strong>
                <small>{upcomingDay(p.event.date)}, {shortDate(p.event.date)} · {clockTime(p.event.time)}</small>
                {p.mine.going && <span className="fd-event__going"><CheckIcon size={13} /> You&apos;re going</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PopularTopics({ topics, active, onPick }) {
  if (!topics.length) return null;
  return (
    <section className="cg-card">
      <h2 className="cg-card__title"><HashIcon size={18} /> Popular topics</h2>
      <div className="fd-topics">
        {topics.map(({ topic: t }) => (
          <button key={t} type="button" className="fd-topic" aria-pressed={active === t} onClick={() => onPick(active === t ? null : t)}>
            #{t}
          </button>
        ))}
      </div>
    </section>
  );
}
