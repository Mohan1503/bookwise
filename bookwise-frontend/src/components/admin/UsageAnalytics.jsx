import { Link } from 'react-router-dom';
import useApiData from '../../hooks/useApiData';
import { getAdminAnalytics } from '../../services/api';

const FIGURES = [
  ['active_readers', 'Active readers', 'last 30 days'],
  ['books_started', 'Books started', 'all time'],
  ['books_finished', 'Books finished', 'all time'],
  ['ai_questions', 'AI requests', 'last 30 days'],
];
const LISTS = [
  ['most_read', 'Most read', 'readers'],
  ['most_asked', 'Most asked about', 'AI requests, 30 days'],
  ['most_wished', 'Most wished for', 'wishlists'],
];
const shortDay = (day) => new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** How readers use the library: totals only, no reader is named. */
export default function UsageAnalytics() {
  const { data, error } = useApiData(getAdminAnalytics);
  if (error) return <p className="admin-alert admin-alert--error" role="alert">{error}</p>;
  if (!data) return null;
  const busiest = Math.max(1, ...data.ai_by_day.map((item) => item.count));

  return (
    <section className="panel admin-card" aria-label="Reading and AI usage">
      <div className="admin-card__head">
        <div>
          <h2 className="admin-card__title">Reading and AI usage</h2>
          <p className="admin-card__hint">Totals only. What readers ask is never stored.</p>
        </div>
      </div>

      <dl className="usage__figures">
        {FIGURES.map(([key, label, period]) => (
          <div key={key}>
            <dt>{label}<small>{period}</small></dt>
            <dd>{data[key]}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h3 className="usage__title">AI requests per day</h3>
        <ol className="usage__chart">
          {data.ai_by_day.map((item, index) => (
            <li key={item.day} title={`${shortDay(item.day)}: ${item.count}`}>
              <span className="usage__count">{item.count || ''}</span>
              <span className="usage__bar" style={{ height: `${(item.count / busiest) * 90}px` }} />
              <span className="usage__day">{index % 4 === 1 ? shortDay(item.day) : ''}</span>
              <span className="sr-only">{shortDay(item.day)}: {item.count} requests</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="usage__lists">
        {LISTS.map(([key, label, unit]) => (
          <div key={key}>
            <h3 className="usage__title">{label} <small>{unit}</small></h3>
            {data[key].length ? (
              <ol>
                {data[key].map((book) => (
                  <li key={book.book_id}>
                    <Link to={`/admin/books/${book.book_id}`}>{book.title}</Link>
                    <span>{book.count}</span>
                  </li>
                ))}
              </ol>
            ) : <p className="admin-card__hint">Nothing yet.</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
