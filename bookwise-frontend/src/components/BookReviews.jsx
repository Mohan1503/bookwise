import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import { deleteReview, getBookReviews, saveReview } from '../services/api';
import Stars from './Stars';
import './BookReviews.css';

const LABELS = ['', 'Did not like it', 'It was OK', 'Liked it', 'Really liked it', 'Loved it'];
const MAX = 2000;
const when = (value) => new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

/** Readers' own ratings and reviews of one book. */
export default function BookReviews({ book }) {
  const { isAuthenticated, user } = useAuth();
  const { data, error, reload } = useApiData(() => getBookReviews(book.id), [book.id, user?.id ?? '']);

  // The server's answer while its reviews table has not been created.
  if (error === 'Reader reviews are not open yet.') return null;

  return (
    <section className="section section--tight" id="reviews">
      <div className="container reviews">
        <div className="reviews__head">
          <h2 className="section-title">Reader reviews</h2>
          {data?.count ? (
            <p className="reviews__average">
              <Stars value={data.average} size={20} />
              <strong>{data.average.toFixed(1)}</strong>
              <span>from {data.count} {data.count === 1 ? 'reader' : 'readers'}</span>
            </p>
          ) : null}
        </div>

        {error ? <p role="alert">Reviews can’t be loaded right now.</p> : null}

        {data ? (
          <div className="reviews__layout">
            {isAuthenticated ? (
              <ReviewForm key={user?.id} bookId={book.id} mine={data.mine} onChange={reload} />
            ) : (
              <div className="reviews__join">
                <h3>Have you read it?</h3>
                <p>Sign in to rate this book and tell other readers what you thought.</p>
                <Link to={`/login?returnTo=${encodeURIComponent(`/books/${book.id}`)}`} className="btn btn--secondary">Sign in to review</Link>
              </div>
            )}
            {data.reviews.length ? (
              <ul className="reviews__list">
                {data.reviews.map((review) => (
                  <li key={review.id}>
                    <p className="reviews__by">
                      <strong>{review.reader}</strong>
                      <Stars value={review.rating} size={15} />
                      <time dateTime={review.created_at}>{when(review.created_at)}</time>
                    </p>
                    <p className="reviews__body">{review.body}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="reviews__none">No written reviews yet. Yours could be the first.</p>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ReviewForm({ bookId, mine, onChange }) {
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [body, setBody] = useState(mine?.body ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ text: '', error: false });

  async function run(action, done) {
    setBusy(true);
    setMessage({ text: '', error: false });
    try {
      await action();
      setMessage({ text: done, error: false });
      onChange();
      return true;
    } catch (error) {
      setMessage({ text: error.message, error: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    if (!rating) {
      setMessage({ text: 'Choose how many stars first.', error: true });
      return;
    }
    run(() => saveReview(bookId, { rating, body }), 'Review saved.');
  }

  async function remove() {
    if (await run(() => deleteReview(bookId), 'Review deleted.')) {
      setRating(0);
      setBody('');
    }
  }

  return (
    <form className="reviews__form" onSubmit={submit}>
      <fieldset>
        <legend>{mine ? 'Your review' : 'Rate this book'}</legend>
        <div className="reviews__stars">
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className={star <= rating ? 'is-on' : ''} title={LABELS[star]}>
              <input type="radio" name="rating" value={star} checked={rating === star} onChange={() => setRating(star)} />
              <Star size={28} fill={star <= rating ? 'currentColor' : 'none'} aria-hidden="true" />
              <span className="sr-only">{star} {star === 1 ? 'star' : 'stars'}: {LABELS[star]}</span>
            </label>
          ))}
          <span aria-hidden="true">{LABELS[rating]}</span>
        </div>
      </fieldset>
      <label className="field__label" htmlFor="review-body">What did you think? (optional)</label>
      <textarea id="review-body" className="input" rows={4} maxLength={MAX} value={body} onChange={(event) => setBody(event.target.value)} />
      <p className="reviews__hint">Everyone can see your review with your first name.</p>
      {mine?.is_hidden ? <p className="reviews__hint">The library has hidden this review, so only you can see it.</p> : null}
      <div className="reviews__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>{mine ? 'Save changes' : 'Post review'}</button>
        {mine ? <button type="button" className="btn btn--ghost" disabled={busy} onClick={remove}>Delete</button> : null}
      </div>
      <p role={message.error ? 'alert' : 'status'} className={message.error ? 'field__error' : 'reviews__hint'}>{message.text}</p>
    </form>
  );
}
