import { useState } from 'react';
import { useAuth } from '@/shared/auth/useAuth';
import { getChildSessionReports } from '@/shared/api/dataService';
import { usePagedList } from '@/shared/hooks/usePagedList';
import { Button, EmptyState, LoadError, Loading } from '@/shared/components';
import { FileIcon, HomeIcon } from '@/shared/components/icons';
import { clockTime, dayOfMonth, isWithinLastDays, monthAbbr, relativeDay, shortDate } from '@/shared/lib/dateLabels';
import { NEW_REPORT_DAYS } from '@/shared/constants/features';
import { firstName, therapyIcon, therapyShort, toneClass } from '@/shared/lib/therapy';
import { ChildReportsCard, ComingUpCard, ContactCard, MonthCard } from './RailCards';

const STATUS = {
  Completed: { label: 'Attended', tone: 'success' },
  Missed: { label: 'Missed', tone: 'danger' },
  Cancelled: { label: 'Cancelled', tone: 'neutral' },
  Postponed: { label: 'Moved', tone: 'neutral' },
};

/** Therapy filter: radio card on web, chips on tablet and mobile (CSS picks one). */
function TherapyFilter({ therapies, value, onChange, variant }) {
  const options = [['all', 'All therapies'], ...therapies.map((t) => [t, therapyShort(t)])];

  if (variant === 'chips') {
    return (
      <div className="mc-chips mc-compact-only" role="group" aria-label="Show sessions for">
        {options.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            className={`mc-chip ${key === 'all' ? '' : toneClass(key)}`}
            onClick={() => onChange(key)}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <fieldset className="cg-card mc-filter mc-wide-only">
      <legend className="cg-card__title">Show sessions for</legend>
      {options.map(([key, label]) => (
        <label key={key} className={`mc-radio ${key === 'all' ? '' : toneClass(key)}`}>
          <input type="radio" name="session-therapy" value={key} checked={value === key} onChange={() => onChange(key)} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

function SessionReport({ session: s, childFirstName }) {
  const status = STATUS[s.status] ?? { label: s.status, tone: 'neutral' };
  const attended = s.status === 'Completed';
  const isNew = attended && isWithinLastDays(s.date, NEW_REPORT_DAYS);
  const Icon = therapyIcon(s.therapy);
  const meta = [
    s.therapistName,
    `${relativeDay(s.date)}, ${clockTime(s.time)}`,
    attended && s.durationMin ? `${s.durationMin} min` : null,
  ].filter(Boolean).join(' · ');

  return (
    <li className={`sr ${toneClass(s.therapy)}`}>
      <div className="sr__date" aria-hidden="true">
        <strong>{dayOfMonth(s.date)}</strong>
        <small>{monthAbbr(s.date)}</small>
      </div>

      <article className={`sr-card ${isNew ? 'sr-card--new' : ''}`} aria-label={`${therapyShort(s.therapy)} session, ${shortDate(s.date)}`}>
        <header className="sr-card__head">
          <span className="mc-tile"><Icon size={18} /></span>
          <div className="sr-card__who">
            <h3>{therapyShort(s.therapy)} session</h3>
            <small>{meta}</small>
          </div>
          <div className="sr-card__pills">
            {isNew && <span className="pill pill--new">New</span>}
            {s.editedAt && <span className="pill pill--neutral">Edited</span>}
            <span className={`pill pill--${status.tone}`}>{status.label}</span>
          </div>
        </header>

        {attended ? (
          <>
            {s.notes && (
              <div className="sr-card__block">
                <span className="cg-label">What we worked on</span>
                <p>{s.notes}</p>
              </div>
            )}
            {s.mood && (
              <div className="sr-card__mood">
                <span className="cg-label">How it went</span>
                <span className="pill pill--neutral">{s.mood}</span>
              </div>
            )}
            {s.homeActivity && (
              <p className="cg-note cg-note--tone">
                <HomeIcon size={16} />
                <span>Try at home: {s.homeActivity}</span>
              </p>
            )}
          </>
        ) : (
          <p className="sr-card__note">
            {s.status === 'Missed' && `No session notes, because ${childFirstName} was absent${s.missedReason ? ` (${s.missedReason.toLowerCase()})` : ''}. Please let the centre know in advance if you can't make it.`}
            {s.status === 'Postponed' && (s.postponedTo
              ? `This session moved to ${shortDate(s.postponedTo.date)}, ${clockTime(s.postponedTo.time)}${s.postponeReason ? `. Reason: ${s.postponeReason}` : ''}.`
              : 'This session moved to a new time. The centre will confirm it with you.')}
            {s.status === 'Cancelled' && 'This session was cancelled. The centre will let you know about a new time.'}
          </p>
        )}
      </article>
    </li>
  );
}

/** Session reports for one child (C2), a page at a time, newest first. The API filters by therapy. */
export default function SessionReportsTab({ child }) {
  const { user } = useAuth();
  const { centre } = child;
  const [therapy, setTherapy] = useState('all');
  const list = usePagedList(
    (page) => getChildSessionReports(child.id, { therapy, page }),
    [user, child.id, therapy],
  );

  const hasAny = child.counts.sessionReports !== 0; // unknown (left out by C1) counts as maybe
  const showFilter = child.therapies.length > 1 && hasAny;
  const pick = (value) => setTherapy(value);

  let content;
  if (list.status === 'loading') {
    content = <Loading label="Loading session reports…" />;
  } else if (list.status === 'error') {
    content = <LoadError error={list.error} onRetry={list.reload} />;
  } else if (list.items.length === 0 && therapy === 'all') {
    content = (
      <EmptyState icon={FileIcon} title="No session reports yet">
        After each session, the therapist&apos;s notes and a home activity will appear here.
      </EmptyState>
    );
  } else if (list.items.length === 0) {
    content = (
      <EmptyState
        icon={FileIcon}
        title={`No ${therapyShort(therapy)} sessions yet`}
        action={<Button variant="secondary" size="sm" onClick={() => pick('all')}>Show all therapies</Button>}
      />
    );
  } else {
    content = (
      <>
        <ol className="sr-list">
          {list.items.map((s) => (
            <SessionReport key={s.id} session={s} childFirstName={firstName(child.name)} />
          ))}
        </ol>
        {list.moreError && <p className="form-error" role="alert">{list.moreError.message}</p>}
        {list.hasMore && (
          <Button variant="secondary" className="mc-more" onClick={list.loadMore} disabled={list.status === 'more'}>
            {list.status === 'more' ? 'Loading…' : 'Show older reports'}
          </Button>
        )}
      </>
    );
  }

  return (
    <>
      <div className="mc-main">
        {showFilter && <TherapyFilter variant="chips" therapies={child.therapies} value={therapy} onChange={pick} />}
        {content}
      </div>

      <aside className="mc-rail" aria-label="Summary">
        <ComingUpCard child={child} centre={centre} />
        <ChildReportsCard child={child} />
        {showFilter && <TherapyFilter variant="radio" therapies={child.therapies} value={therapy} onChange={pick} />}
        <MonthCard summary={list.last?.monthSummary} />
        <ContactCard centre={centre} question="Question about a session?" />
      </aside>
    </>
  );
}
