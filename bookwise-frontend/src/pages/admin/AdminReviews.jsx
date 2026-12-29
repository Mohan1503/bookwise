import { useState } from 'react';
import { Eye, EyeOff, MessageSquare } from 'lucide-react';
import useApiData from '../../hooks/useApiData';
import { listAdminReviews, setReviewHidden } from '../../services/api';
import { formatDate } from '../../utils/admin';

/** Read what readers wrote, and hide anything that shouldn't be on the site. */
export default function AdminReviews() {
  const { data, error, reload } = useApiData(listAdminReviews);
  const [problem, setProblem] = useState('');
  const reviews = data ?? [];

  async function toggle(review) {
    setProblem('');
    try {
      await setReviewHidden(review.id, !review.is_hidden);
      reload();
    } catch (reason) {
      setProblem(reason.message);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page__intro">
        <p className="admin-page__lead">A hidden review disappears from the book&rsquo;s page and no longer counts in its rating.</p>
      </div>
      {error || problem ? <p className="admin-alert admin-alert--error" role="alert">{error || problem}</p> : null}
      <section className="panel admin-card">
        <div className="admin-card__head">
          <h2 className="admin-card__title">Reader reviews</h2>
          <span className="admin-card__hint">{reviews.length} newest</span>
        </div>
        {data && !reviews.length ? (
          <div className="admin-empty">
            <MessageSquare size={26} aria-hidden="true" />
            <h3>No reviews yet</h3>
            <p>They appear here as soon as readers write them.</p>
          </div>
        ) : null}
        <ul className="admin-reviews">
          {reviews.map((review) => (
            <li key={review.id}>
              <div>
                <strong>{review.book_title}</strong>
                <small>{review.rating} of 5 stars from {review.reader}, {formatDate(review.created_at)}{review.is_hidden ? ' (hidden)' : ''}</small>
                {review.body ? <p>{review.body}</p> : null}
              </div>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => toggle(review)}>
                {review.is_hidden ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
                {review.is_hidden ? 'Show' : 'Hide'}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
