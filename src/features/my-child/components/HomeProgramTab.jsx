import { useId, useState } from 'react';
import { useAuth } from '@/shared/auth/useAuth';
import {
  getHomeProgram, isGoalLeftHomeProgram, logPractice, removePractice,
} from '@/shared/api/dataService';
import { useAsync } from '@/shared/hooks/useAsync';
import { Button, EmptyState, LoadError, Loading } from '@/shared/components';
import {
  AlertIcon, CheckIcon, ChevronRightIcon, HomeIcon, InfoIcon,
} from '@/shared/components/icons';
import { dayDate, isWithinLastDays, localDay, shortDate } from '@/shared/lib/dateLabels';
import { GOAL_UPDATED_DAYS } from '@/shared/constants/features';
import { today } from '@/shared/lib/format';
import {
  LOG_WINDOW_DAYS, MAX_WEEKS_BACK, addDays, canLogOn, targetLabel, weekDays, weekStart,
} from '@/shared/lib/practice';
import { firstName, therapyName, toneClass } from '@/shared/lib/therapy';
import { ContactCard } from './RailCards';

const NOTE_MAX = 300;
const RESULTS = [
  { value: 'easy', label: 'Went well' },
  { value: 'tried', label: 'Tried' },
  { value: 'hard', label: 'Was hard' },
];
const resultLabel = (value) => RESULTS.find((r) => r.value === value)?.label ?? 'Done';
const weekday = (iso) => new Date(`${iso}T00:00`).toLocaleDateString('en-IN', { weekday: 'short' });

/** Changed by the therapist in the last GOAL_UPDATED_DAYS days (today included): the card shows "Updated". */
const isRecent = (iso) => Boolean(iso) && isWithinLastDays(localDay(iso), GOAL_UPDATED_DAYS);

/** `thisWeek` is the Monday of the server's current week (see HomeProgramTab). */
function weekTitle(start, thisWeek) {
  if (start === thisWeek) return 'This week';
  if (start === addDays(thisWeek, -7)) return 'Last week';
  return `Week of ${shortDate(start)}`;
}

/** Instructions are plain text; each line is one step. */
function Instructions({ text }) {
  const lines = (text ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) return <p className="hp-text">{lines[0]}</p>;
  return <ol className="hp-steps">{lines.map((line, i) => <li key={i}>{line}</li>)}</ol>;
}

const monthOf = (iso, month = 'long') => new Date(`${iso}T00:00`).toLocaleDateString('en-IN', { month });

/** "this week", "that week", "this month", "in November", "this quarter (Oct–Dec)", "in Jul–Sep". `now` is the server's date. */
function periodText({ start, end }, period, now) {
  const current = now >= start && now <= end;
  if (period === 'Week') return current ? 'this week' : 'that week';
  if (period === 'Month') return current ? 'this month' : `in ${monthOf(start)}`;
  const months = `${monthOf(start, 'short')}–${monthOf(end, 'short')}`;
  return current ? `this quarter (${months})` : `in ${months}`;
}

function Progress({ goal, now }) {
  const { target, progress } = goal;
  if (!(target.count > 0)) return null; // no target from the server: nothing to measure against
  const reached = progress.done >= target.count;
  const pct = Math.min(100, Math.round((progress.done / target.count) * 100));
  const when = periodText(progress, target.period, now);
  return (
    <div className="hp-progress">
      <div
        className="gl-progress"
        role="progressbar"
        aria-label={`Practice ${when}`}
        aria-valuenow={progress.done}
        aria-valuemin={0}
        aria-valuemax={target.count}
      >
        <span className="gl-progress__track">
          <span className={`gl-progress__fill ${reached ? 'gl-progress__fill--done' : ''}`} style={{ width: `${pct}%` }} />
        </span>
      </div>
      <span className={`hp-progress__label ${reached ? 'hp-progress__label--done' : ''}`}>
        {reached && <CheckIcon size={14} />}
        <strong>{progress.done} of {target.count}</strong> {when}
      </span>
    </div>
  );
}

/** Add, change or remove the log for one day. */
function DayEditor({ id, goal, day, log, now, onSave, onRemove, onCancel }) {
  const [result, setResult] = useState(log?.result ?? null);
  const [note, setNote] = useState(log?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message || 'Could not save. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div id={id} className="hp-editor" role="group" aria-label={`Practice on ${dayDate(day)}`}>
      <strong className="hp-editor__day">{dayDate(day)}{day === now ? ' (today)' : ''}</strong>
      <div>
        <span className="hp-editor__label">How did it go? <small>Optional</small></span>
        <div className="hp-results">
          {RESULTS.map((r) => (
            <button
              key={r.value}
              type="button"
              className="hp-result"
              aria-pressed={result === r.value}
              onClick={() => setResult(result === r.value ? null : r.value)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <label className="hp-editor__label" htmlFor={`${id}-note`}>
        Note for {goal.therapistFirstName ?? 'your therapist'} <small>Optional</small>
      </label>
      <textarea
        id={`${id}-note`}
        className="hp-note"
        rows={2}
        maxLength={NOTE_MAX}
        placeholder="e.g. He asked for apple on his own!"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <small className="hp-count" aria-live="polite">{note.length}/{NOTE_MAX}</small>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="hp-editor__actions">
        {log && (
          <Button variant="secondary" size="sm" className="hp-remove" disabled={busy} onClick={() => run(onRemove)}>
            Remove
          </Button>
        )}
        <span className="hp-editor__spacer" />
        <Button variant="secondary" size="sm" disabled={busy} onClick={onCancel}>Cancel</Button>
        <Button size="sm" disabled={busy} onClick={() => run(() => onSave({ result, note }))}>
          {busy ? 'Saving…' : log ? 'Save' : 'Mark as done'}
        </Button>
      </div>
    </div>
  );
}

function HomeGoalCard({ goal, week, onSave, onRemove }) {
  const editorId = useId();
  const [open, setOpen] = useState(null); // the day being logged
  const logByDay = Object.fromEntries(goal.logs.map((l) => [l.date, l]));
  const notes = goal.logs.filter((l) => l.note);
  const now = week.today ?? today(); // the server's date, so the open days match what it accepts

  return (
    <li className="gl-card hp-card">
      <div className="gl-card__top">
        <h3>{goal.description}</h3>
        <span className="hp-pills">
          {isRecent(goal.changedAt) && <span className="pill pill--new">Updated</span>}
          <span className="pill pill--tone">{targetLabel(goal.target)}</span>
        </span>
      </div>

      <Instructions text={goal.instructions} />
      <Progress goal={goal} now={now} />

      <div className="hp-days" role="group" aria-label="Days practised">
        {weekDays(week.start).map((day) => {
          const log = logByDay[day];
          const editable = goal.canLog && canLogOn(day, goal.logFrom, now);
          const state = log ? `practised${log.result ? `, ${resultLabel(log.result).toLowerCase()}` : ''}` : 'not logged';
          return (
            <button
              key={day}
              type="button"
              className={`hp-day ${log ? 'hp-day--done' : ''} ${day === now ? 'hp-day--today' : ''}`}
              disabled={!editable}
              aria-expanded={editable ? open === day : undefined}
              aria-controls={open === day ? editorId : undefined}
              aria-label={`${dayDate(day)}: ${state}${editable ? '' : day > now ? ' (not yet)' : ' (too far back to change)'}`}
              onClick={() => setOpen(open === day ? null : day)}
            >
              <span className="hp-day__name">{weekday(day)}</span>
              <span className="hp-day__mark" aria-hidden="true">{log ? <CheckIcon size={15} /> : Number(day.slice(8))}</span>
            </button>
          );
        })}
      </div>

      {open && (
        <DayEditor
          key={open}
          id={editorId}
          goal={goal}
          day={open}
          log={logByDay[open]}
          now={now}
          onSave={async (values) => { await onSave(goal, open, values); setOpen(null); }}
          onRemove={async () => { await onRemove(goal, open); setOpen(null); }}
          onCancel={() => setOpen(null)}
        />
      )}

      {notes.length > 0 && (
        <ul className="hp-notes" aria-label="Your notes this week">
          {notes.map((l) => (
            <li key={l.date}>
              <strong>{weekday(l.date)} · {resultLabel(l.result)}</strong> {l.note}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Home program: the child's goals the therapist marked "Home program", each with its instructions
 * and a practice target (N times a week / month / quarter). Parents log the days they practised.
 */
export default function HomeProgramTab({ child }) {
  const { user } = useAuth();
  const [week, setWeekState] = useState(null); // null = this week
  // "A goal has left" banner: shown after a 409, cleared on the next successful change or week switch.
  const [left, setLeft] = useState(false);
  const setWeek = (next) => {
    setLeft(false);
    setWeekState(next);
  };
  // `askedFor` records which request an answer belongs to (null = the current week).
  const { status, data, error, reload, setData } = useAsync(
    async () => ({ ...(await getHomeProgram(child.id, week ?? undefined)), askedFor: week }),
    [user, child.id, week],
  );

  // "Today" and "this week" are the server's (H1 week.today), not the phone's: the server logs
  // against its own date, so a phone with a wrong clock or time zone must not pick another week.
  const now = data?.week.today ?? today();
  const thisWeek = weekStart(now);
  // Only an answer to the request on screen is drawn. While a week switch loads (or after it
  // failed), the last answer is for another week, and a parent would take its cards for this one's.
  const fresh = Boolean(data) && data.askedFor === week;
  const shown = fresh ? data.week : null;
  const start = shown?.start ?? week ?? thisWeek; // the week in the title
  const earliest = addDays(thisWeek, -7 * MAX_WEEKS_BACK);
  const therapies = fresh ? data.therapies : [];
  const goals = therapies.flatMap((t) => t.goals);
  const onTarget = goals.filter((g) => g.target.count > 0 && g.progress.done >= g.target.count).length;

  // Apply a change to one goal in place, so the page doesn't reload.
  const updateGoal = (goalId, change) => setData((d) => ({
    ...d,
    therapies: d.therapies.map((t) => ({ ...t, goals: t.goals.map((g) => (g.id === goalId ? change(g) : g)) })),
  }));

  const handleError = (err) => {
    if (isGoalLeftHomeProgram(err)) {
      setLeft(true);
      reload();
      return;
    }
    throw err;
  };

  const save = async (goal, day, values) => {
    try {
      const res = await logPractice(goal.id, day, values);
      setLeft(false);
      updateGoal(goal.id, (g) => {
        const isNew = !g.logs.some((l) => l.date === day);
        // An empty or partial body: keep what was sent, and count a new day in the period ourselves.
        const log = res?.log?.date
          ? res.log
          : { date: day, result: values.result ?? null, note: values.note?.trim() || null };
        const inPeriod = day >= g.progress.start && day <= g.progress.end;
        const fallbackProgress = isNew && inPeriod ? { ...g.progress, done: g.progress.done + 1 } : g.progress;
        return {
          ...g,
          logs: [...g.logs.filter((l) => l.date !== day), log].sort((a, b) => a.date.localeCompare(b.date)),
          progress: res?.progress?.start === g.progress.start ? res.progress : fallbackProgress,
        };
      });
    } catch (err) {
      handleError(err);
    }
  };

  const remove = async (goal, day) => {
    try {
      await removePractice(goal.id, day);
      setLeft(false);
      updateGoal(goal.id, (g) => {
        const had = g.logs.some((l) => l.date === day);
        const inPeriod = had && day >= g.progress.start && day <= g.progress.end;
        return {
          ...g,
          logs: g.logs.filter((l) => l.date !== day),
          progress: inPeriod ? { ...g.progress, done: Math.max(0, g.progress.done - 1) } : g.progress,
        };
      });
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <>
      <div className="mc-main">
        <div className="hp-week" aria-label="Choose a week">
          <button
            type="button"
            className="hp-week__btn"
            aria-label="Previous week"
            disabled={start <= earliest || status === 'loading'}
            onClick={() => setWeek(addDays(start, -7))}
          >
            <ChevronRightIcon size={18} className="hp-week__prev" />
          </button>
          <span className="hp-week__label" aria-live="polite">
            <strong>{weekTitle(start, thisWeek)}</strong>
            <small>{shortDate(start)} – {shortDate(addDays(start, 6))}</small>
          </span>
          <button
            type="button"
            className="hp-week__btn"
            aria-label="Next week"
            disabled={start >= thisWeek || status === 'loading'}
            onClick={() => setWeek(addDays(start, 7) >= thisWeek ? null : addDays(start, 7))}
          >
            <ChevronRightIcon size={18} />
          </button>
        </div>

        {left && (
          <p className="cg-note cg-note--warning" role="status">
            <AlertIcon size={16} />
            <span>A goal has left your home program. Your therapist may have paused it or moved it back to sessions.</span>
          </p>
        )}

        {!fresh && status === 'loading' && <Loading label="Loading the home program…" />}
        {status === 'error' && <LoadError error={error} onRetry={reload} />}

        {fresh && goals.length === 0 && (
          <EmptyState icon={HomeIcon} title="No home program yet">
            When a therapist gives {firstName(child.name)} a goal to practise at home, it shows up here with simple steps.
          </EmptyState>
        )}

        {goals.length > 0 && (
          <>
            <p className="cg-note cg-note--info">
              <InfoIcon size={16} />
              <span>
                Practise these at home between sessions. Tap a day to log it: today or up to {LOG_WINDOW_DAYS} days back.
                Your notes go to the therapist.
              </span>
            </p>
            {therapies.map((t) => (
              <section key={t.therapy} className={`gl-group ${toneClass(t.therapy)}`}>
                <h2 className="gl-group__head">
                  <span className="gl-group__dot" aria-hidden="true" />
                  {therapyName(t.therapy)}
                  {t.therapistName && <span className="gl-group__who">· {t.therapistName}</span>}
                </h2>
                <ul className="gl-list">
                  {t.goals.map((g) => (
                    <HomeGoalCard
                      key={`${g.id}-${shown.start}`}
                      goal={{ ...g, therapistFirstName: t.therapistName ? firstName(t.therapistName) : null }}
                      week={shown}
                      onSave={save}
                      onRemove={remove}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>

      <aside className="mc-rail" aria-label="Summary">
        {goals.length > 0 && (
          <section className="cg-card">
            <h2 className="cg-card__title">
              {goals.length} home {goals.length === 1 ? 'goal' : 'goals'} for {firstName(child.name)}
            </h2>
            <div className="mc-stats mc-stats--2">
              <div className="mc-stat mc-stat--success"><strong>{onTarget}</strong><span>Target reached</span></div>
              <div className="mc-stat mc-stat--info"><strong>{goals.length - onTarget}</strong><span>Keep going</span></div>
            </div>
            <p className="mc-muted mc-small">Targets count this week, month or quarter, as each goal says.</p>
          </section>
        )}
        {/* Wide screens only: on tablet and mobile the note above the goals says the same. */}
        <section className="cg-card mc-wide-only">
          <h2 className="cg-card__title"><HomeIcon size={18} /> How it works</h2>
          <ul className="hp-how">
            <li>Your therapist picks the goals to practise at home and how often.</li>
            <li>Follow the steps during everyday routines, like meals or bath time.</li>
            <li>Log the days you practised. Short and regular works best.</li>
          </ul>
        </section>
        <ContactCard centre={child.centre} question="Question about practice at home?" />
      </aside>
    </>
  );
}
