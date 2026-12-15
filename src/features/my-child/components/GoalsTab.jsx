import { Link } from 'react-router-dom';
import { useAuth } from '@/shared/auth/useAuth';
import { getChildGoals } from '@/shared/api/dataService';
import { useAsync } from '@/shared/hooks/useAsync';
import { EmptyState, LoadError, Loading } from '@/shared/components';
import { CalendarDayIcon, ChevronRightIcon, ClockIcon, HomeIcon, InfoIcon, TargetIcon } from '@/shared/components/icons';
import { daysFromToday, shortDate } from '@/shared/lib/dateLabels';
import { firstName, therapyName, toneClass } from '@/shared/lib/therapy';
import { MY_CHILD_PATH } from '../paths';
import { ContactCard, NextReviewCard } from './RailCards';

// C4 goal `status` (capitalised, from the API). Not the same thing as the trend keys below.
const GOAL_STATUS = { ACHIEVED: 'Achieved' };

// What the parent sees for each goal's progress, keyed by C4 `trend` (lower case), plus 'achieved'.
const TREND = {
  on_track: { label: 'On track', tone: 'success' },
  almost: { label: 'Almost there', tone: 'success' },
  needs_practice: { label: 'Needs practice', tone: 'warning' },
  achieved: { label: 'Achieved', tone: 'info' },
};
// No trend yet (null): show no label rather than guess "On track" for the parent.
const trendOf = (goal) => (goal.status === GOAL_STATUS.ACHIEVED ? 'achieved' : goal.trend ?? null);

function updatedWhen(iso) {
  const n = daysFromToday(iso);
  if (n === 0) return 'today';
  if (n === -1) return 'yesterday';
  return shortDate(iso);
}

// Progress as a whole 0–100. The API always sends one; anything missing or out of range is drawn
// safely instead of breaking the bar (an achieved goal is full).
function percentOf(goal, achieved) {
  const n = Number(goal.progress);
  if (!Number.isFinite(n)) return achieved ? 100 : 0;
  return Math.round(Math.min(100, Math.max(0, n)));
}

function GoalCard({ goal: g, childId }) {
  const trend = trendOf(g);
  const pill = TREND[trend];
  const achieved = trend === 'achieved';
  const progress = percentOf(g, achieved);
  // A goal the family practises at home (C4 practiceAt). Achieved ones have left the home program.
  const atHome = g.practiceAt === 'Home' && !achieved;
  // Either date can be missing (no target set yet), so the line is left out rather than "Invalid Date".
  const metaDate = achieved ? g.achievedOn ?? g.updatedOn : g.targetDate;

  return (
    <li className="gl-card">
      <div className="gl-card__top">
        <h3>{g.description}</h3>
        <span className="hp-pills">
          {atHome && <span className="pill pill--tone"><HomeIcon size={12} /> At home</span>}
          {pill && <span className={`pill pill--${pill.tone}`}>{pill.label}</span>}
        </span>
      </div>

      <div
        className="gl-progress"
        role="progressbar"
        aria-label={`Progress: ${g.description}`}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span className="gl-progress__track">
          <span className={`gl-progress__fill ${achieved ? 'gl-progress__fill--done' : ''}`} style={{ width: `${progress}%` }} />
        </span>
        <span className={`gl-progress__pct ${achieved ? 'gl-progress__pct--done' : ''}`}>{progress}%</span>
      </div>

      <div className="gl-card__meta">
        {metaDate && (
          <span>
            <CalendarDayIcon size={13} />
            {achieved ? `Achieved ${shortDate(metaDate)}` : `Target ${shortDate(metaDate)}`}
          </span>
        )}
        {g.updatedOn && (
          <span>
            <ClockIcon size={13} /> Updated {updatedWhen(g.updatedOn)}
            {g.updatedByName ? ` by ${firstName(g.updatedByName)}` : ''}
          </span>
        )}
      </div>

      {atHome && (
        <Link className="gl-home" to={`${MY_CHILD_PATH}/home-program?child=${childId}`}>
          <HomeIcon size={15} /> See the steps and log practice in the home program <ChevronRightIcon size={15} />
        </Link>
      )}
    </li>
  );
}

export default function GoalsTab({ child }) {
  const { user } = useAuth();
  const { centre } = child;
  const { status, data, error, reload } = useAsync(() => getChildGoals(child.id), [user, child.id]);
  const goals = data?.items ?? [];

  // One group per therapy, in the order of the child's therapies.
  const order = [...new Set([...child.therapies, ...goals.map((g) => g.therapy)])];
  const groups = order
    .map((therapy) => ({ therapy, goals: goals.filter((g) => g.therapy === therapy) }))
    .filter((group) => group.goals.length > 0);

  // The server's counts (C4 summary). If it leaves them out, the card shows no numbers rather than our own count.
  const summary = data?.summary ?? null;

  return (
    <>
      <div className="mc-main">
        {!data && status === 'loading' && <Loading label="Loading goals…" />}
        {!data && status === 'error' && <LoadError error={error} onRetry={reload} />}
        {data && goals.length === 0 && (
          <EmptyState icon={TargetIcon} title="No goals yet">
            Goals are agreed with you at the first review after the assessment. They will show up here.
          </EmptyState>
        )}
        {goals.length > 0 && (
          <>
            <p className="cg-note cg-note--info">
              <InfoIcon size={16} />
              <span>Goals are set with you at each review. Therapists update progress after sessions, so you always see the latest.</span>
            </p>
            {groups.map((group) => {
              const therapist = group.goals.find((g) => g.updatedByName)?.updatedByName;
              return (
                <section key={group.therapy} className={`gl-group ${toneClass(group.therapy)}`}>
                  <h2 className="gl-group__head">
                    <span className="gl-group__dot" aria-hidden="true" />
                    {therapyName(group.therapy)}
                    {therapist && <span className="gl-group__who">· {therapist}</span>}
                  </h2>
                  <ul className="gl-list">
                    {group.goals.map((g) => <GoalCard key={g.id} goal={g} childId={child.id} />)}
                  </ul>
                </section>
              );
            })}
          </>
        )}
      </div>

      <aside className="mc-rail" aria-label="Summary">
        {goals.length > 0 && (
          <section className="cg-card">
            <h2 className="cg-card__title">{summary?.total ?? goals.length} goals for {firstName(child.name)}</h2>
            {summary && (
              <div className="mc-stats mc-stats--3">
                <div className="mc-stat mc-stat--success"><strong>{summary.onTrack}</strong><span>On track</span></div>
                <div className="mc-stat mc-stat--warning"><strong>{summary.needsPractice}</strong><span>Needs practice</span></div>
                <div className="mc-stat mc-stat--info"><strong>{summary.achieved}</strong><span>Achieved</span></div>
              </div>
            )}
          </section>
        )}
        <NextReviewCard review={child.nextReview} />
        <ContactCard centre={centre} question="Question about a goal?" />
      </aside>
    </>
  );
}
