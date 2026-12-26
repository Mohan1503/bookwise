import { useState } from 'react';
import { Flame } from 'lucide-react';
import useApiData from '../hooks/useApiData';
import { localToday } from '../reader/activity';
import { getReadingStats, saveReadingGoal } from '../services/api';
import './ReadingGoals.css';

const WEEKS = 18;
const RING = 2 * Math.PI * 52;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function level(pages) {
  if (!pages) return 0;
  if (pages < 5) return 1;
  if (pages < 15) return 2;
  return pages < 30 ? 3 : 4;
}

/** The last 18 weeks as columns of days, Monday first, ending with this week. */
function calendarWeeks(days) {
  const pages = new Map(days.map((item) => [item.day, item.pages]));
  const today = new Date();
  const monday = today.getDate() - ((today.getDay() + 6) % 7);
  return Array.from({ length: WEEKS }, (_, week) => Array.from({ length: 7 }, (__, weekday) => {
    const date = new Date(today.getFullYear(), today.getMonth(), monday - (WEEKS - 1 - week) * 7 + weekday);
    return { key: localToday(date), date, future: date > today, pages: pages.get(localToday(date)) ?? 0 };
  }));
}

function GoalForm({ goal, onSave, onCancel, busy }) {
  function submit(event) {
    event.preventDefault();
    onSave(Number(new FormData(event.currentTarget).get('target')));
  }
  return (
    <form className="goals__form" onSubmit={submit}>
      <label htmlFor="goal-target">Books to finish in {goal.year}</label>
      <div>
        <input id="goal-target" name="target" className="input" type="number" min="1" max="365" required defaultValue={goal.target ?? 12} />
        <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function Goal({ goal, onChange }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const share = goal.target ? Math.min(1, goal.finished / goal.target) : 0;
  const left = goal.target ? goal.target - goal.finished : 0;

  async function save(target) {
    setBusy(true);
    setError('');
    try {
      onChange(await saveReadingGoal({ year: goal.year, target }));
      setEditing(false);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="goals__goal">
      <svg className="goals__ring" viewBox="0 0 120 120" role="img" aria-label={goal.target ? `${goal.finished} of ${plural(goal.target, 'book')} finished` : `${plural(goal.finished, 'book')} finished, no goal set`}>
        <circle className="goals__ring-track" cx="60" cy="60" r="52" />
        {share > 0 ? (
          <circle className="goals__ring-fill" cx="60" cy="60" r="52" strokeDasharray={`${share * RING} ${RING}`} transform="rotate(-90 60 60)" />
        ) : null}
        <text className="goals__ring-value" x="60" y="64">{goal.finished}</text>
        <text className="goals__ring-label" x="60" y="82">{goal.target ? `of ${goal.target}` : 'finished'}</text>
      </svg>
      <div className="goals__text">
        <h3>{goal.year} reading goal</h3>
        {editing ? <GoalForm goal={goal} onSave={save} onCancel={() => setEditing(false)} busy={busy} /> : (
          <>
            <p>
              {!goal.target ? 'How many books would you like to finish this year?'
                : left > 0 ? `${plural(left, 'book')} to go.` : 'Goal reached. Well done!'}
            </p>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setEditing(true)}>
              {goal.target ? 'Change goal' : 'Set a goal'}
            </button>
          </>
        )}
        {error ? <p className="field__error" role="alert">{error}</p> : null}
      </div>
    </div>
  );
}

/** Reading streak, yearly goal and activity calendar for the profile page. */
export default function ReadingGoals() {
  const stats = useApiData(() => getReadingStats(localToday()));
  const data = stats.data;

  if (!data) {
    return (
      <div className="panel">
        <h2 className="panel__title">Streak and goal</h2>
        <p className="panel__hint" role={stats.error ? 'alert' : 'status'}>
          {stats.error ? 'Your streak and goal can’t be loaded right now.' : 'Loading your reading…'}
        </p>
      </div>
    );
  }

  const streak = data.current_streak;
  return (
    <div className="panel">
      <h2 className="panel__title">Streak and goal</h2>
      <div className="goals__top">
        <div className={`goals__streak${streak ? ' is-lit' : ''}`}>
          <span className="goals__flame" aria-hidden="true"><Flame size={26} /></span>
          <div className="goals__text">
            <h3>{streak ? `${streak}-day streak` : 'No streak yet'}</h3>
            <p>
              {data.read_today ? 'You’ve read today.' : streak ? 'Read today to keep it going.' : 'Read a few pages today to start one.'}
              {data.longest_streak > streak ? ` Your best is ${plural(data.longest_streak, 'day')}.` : ''}
            </p>
          </div>
        </div>
        <Goal goal={data.goal} onChange={(goal) => stats.setData((current) => ({ ...current, goal }))} />
      </div>

      <div className="goals__calendar" role="img" aria-label={`You read on ${plural(data.days.length, 'day')} in the last ${WEEKS} weeks`}>
        {calendarWeeks(data.days).map((week) => (
          <div className="goals__week" key={week[0].key}>
            {week.map((day) => (
              <span
                key={day.key}
                className={`goals__day goals__day--${level(day.pages)}${day.future ? ' is-future' : ''}`}
                title={day.future ? undefined : `${day.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${day.pages ? plural(day.pages, 'page') : 'no reading'}`}
              />
            ))}
          </div>
        ))}
      </div>
      <p className="goals__legend">
        <span>Last {WEEKS} weeks</span>
        <span aria-hidden="true">Less {[0, 1, 2, 3, 4].map((step) => <i key={step} className={`goals__day goals__day--${step}`} />)} More</span>
      </p>
    </div>
  );
}
