import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/shared/auth/useAuth';
import { COMING_UP_DAYS, getChildReports, getComingUp } from '@/shared/api/dataService';
import { useAsync } from '@/shared/hooks/useAsync';
import { CardError, Loading } from '@/shared/components';
import {
  AlertIcon, CalendarDayIcon, CalendarIcon, ChevronRightIcon, FileIcon, LockIcon, PhoneIcon,
} from '@/shared/components/icons';
import {
  clockTime, currentMonthName, dayOfMonth, longDate, monthAbbr, shortDate, upcomingDay,
} from '@/shared/lib/dateLabels';
import { therapyName, toneClass } from '@/shared/lib/therapy';
import { MY_CHILD_PATH } from '../paths';

// Cards for the right-hand column (web) or the summary grid above the list (tablet, mobile).

const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`;

// A session without a visit type is a therapy session, as on the care team's side.
const visitLabel = (v) => (v === 'assessment' ? 'Assessment' : 'Therapy session');

/** Booked sessions and centre closures in the next COMING_UP_DAYS days (C3). */
export function ComingUpCard({ child, centre }) {
  const { user } = useAuth();
  const { status, data, error, reload } = useAsync(() => getComingUp(child.id), [user, child.id]);
  const sessions = data?.sessions ?? [];
  const closures = data?.closures ?? [];

  return (
    <section className="cg-card">
      <header className="cg-card__head">
        <h2 className="cg-card__title"><CalendarDayIcon size={18} /> Coming up</h2>
        <span className="cg-card__aside">Next {COMING_UP_DAYS} days</span>
      </header>

      {!data && status === 'loading' && <Loading compact />}
      {!data && status === 'error' && <CardError error={error} onRetry={reload} />}
      {data && sessions.length > 0 && (
        <ul className="mc-upcoming">
          {sessions.map((s) => (
            <li key={s.id} className={`mc-upcoming__item ${toneClass(s.therapy)}`}>
              <span className="mc-datetile" aria-hidden="true">
                <strong>{dayOfMonth(s.date)}</strong>
                <small>{monthAbbr(s.date)}</small>
              </span>
              <span className="mc-upcoming__text">
                <strong>{therapyName(s.therapy)}</strong>
                <small>
                  <span className="sr-only">{shortDate(s.date)}, </span>
                  {[visitLabel(s.visitType), `${upcomingDay(s.date)} · ${clockTime(s.time)}`, s.therapistName].filter(Boolean).join(' · ')}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}
      {data && sessions.length === 0 && <p className="mc-muted">No sessions booked in the next {COMING_UP_DAYS} days.</p>}

      {closures.map((c) => (
        <p key={c.date} className="cg-note cg-note--warning mc-note-sm">
          <AlertIcon size={14} /> {upcomingDay(c.date)} {shortDate(c.date)}: {c.reason}
        </p>
      ))}

      {centre?.phone && (
        <p className="cg-card__foot">
          <PhoneIcon size={14} />
          <span>Can&apos;t make it? <a href={telHref(centre.phone)}>Call the centre</a> a day before.</span>
        </p>
      )}
    </section>
  );
}

/** The 4 most recently shared child reports (C6, sorted in dataService), linking to the Child reports tab. */
export function ChildReportsCard({ child }) {
  const { user } = useAuth();
  const { search } = useLocation();
  const { status, data, error, reload } = useAsync(() => getChildReports(child.id), [user, child.id]);
  const reports = data ?? [];
  const to = { pathname: `${MY_CHILD_PATH}/reports`, search };

  return (
    <section className="cg-card">
      <header className="cg-card__head">
        <h2 className="cg-card__title">Child reports</h2>
        {reports.length > 0 && <Link to={to} className="cg-card__link">See all</Link>}
      </header>

      {!data && status === 'loading' && <Loading compact />}
      {!data && status === 'error' && <CardError error={error} onRetry={reload} />}
      {data && reports.length > 0 && (
        <ul className="mc-docs">
          {reports.slice(0, 4).map((r) => (
            <li key={r.id}>
              <Link to={to} className={`mc-doc ${toneClass(r.therapy)}`}>
                <span className="mc-tile mc-tile--sm"><FileIcon size={16} /></span>
                <span className="mc-doc__text">
                  <strong>{r.title}</strong>
                  <small>Shared {shortDate(r.sharedOn)} · v{r.version}</small>
                </span>
                <ChevronRightIcon size={16} className="mc-doc__go" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && reports.length === 0 && (
        <p className="mc-muted">Assessment and review reports appear here once the care team shares them.</p>
      )}

      <p className="mc-lock"><LockIcon size={13} /> Shared reports are locked. Changes come as a new version.</p>
    </section>
  );
}

/** Attended vs missed sessions this calendar month (C2 monthSummary, all therapies). */
export function MonthCard({ summary }) {
  if (!summary) return null;
  const { attended = 0, missed = 0 } = summary;

  return (
    <section className="cg-card">
      <h2 className="cg-card__title">{currentMonthName()} so far</h2>
      <div className="mc-stats mc-stats--2">
        <div className="mc-stat mc-stat--success"><strong>{attended}</strong><span>Attended</span></div>
        <div className="mc-stat mc-stat--danger"><strong>{missed}</strong><span>Missed</span></div>
      </div>
    </section>
  );
}

/** The next review meeting with the care team. */
export function NextReviewCard({ review }) {
  if (!review) return null;
  return (
    <section className="cg-card">
      <h2 className="cg-card__title"><CalendarIcon size={18} /> Next review</h2>
      <div className="mc-review">
        <strong>{review.title} · {longDate(review.date)}</strong>
        {review.note && <p className="mc-muted">{review.note}</p>}
      </div>
    </section>
  );
}

/**
 * "Question about …?" card. Messaging the care team is out of scope for the MVP,
 * so parents call the centre's front desk instead.
 */
export function ContactCard({ centre, question }) {
  if (!centre?.phone) return null;
  return (
    <aside className="cg-help">
      <PhoneIcon size={18} />
      <div>
        <strong>{question}</strong>
        <span>{centre.name} front desk · <a href={telHref(centre.phone)}>{centre.phone}</a></span>
      </div>
    </aside>
  );
}
