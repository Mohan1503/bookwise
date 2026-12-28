import { Link } from 'react-router-dom';
import { BookOpen, Heart, Star } from 'lucide-react';
import BookCover from './BookCover';
import { useWishlist } from '../context/WishlistContext';
import { readPath } from '../utils/openBook';
import './BookCard.css';

/**
 * Catalogue card used on Explore, landing page, wishlist and related
 * book rails.
 */
export default function BookCard({ book }) {
  const { isInWishlist, toggleWishlist } = useWishlist();

  const saved = isInWishlist(book.id);
  const readTo = readPath(book);

  function handleWishlist() {
    toggleWishlist(book.id);
  }

  return (
    <article className="book-card">
      <Link
        to={`/books/${book.id}`}
        className="book-card__media"
        aria-label={`View details for ${book.title}`}
      >
        <BookCover book={book} />
        <span className="book-card__category">{book.category}</span>
        {readTo ? (
          <span className="book-card__readable">
            <BookOpen size={13} aria-hidden="true" /> Free to read
          </span>
        ) : null}
      </Link>

      <div className="book-card__body">
        <div className="book-card__meta">
          <span className="book-card__rating" aria-label={`Rated ${book.rating} out of 5`}>
            <Star size={14} aria-hidden="true" />
            {book.rating.toFixed(1)}
          </span>
          <span className="book-card__author">{book.author}</span>
        </div>

        <h3 className="book-card__title">
          <Link to={`/books/${book.id}`}>{book.title}</Link>
        </h3>

        <div className="book-card__footer">
            <button
              type="button"
              className="icon-btn"
              onClick={handleWishlist}
              aria-pressed={saved}
              aria-label={
                saved ? `Remove ${book.title} from wishlist` : `Add ${book.title} to wishlist`
              }
              title={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              <Heart size={17} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>

            {readTo ? (
              <Link to={readTo} className="btn btn--primary btn--sm" aria-label={`Read ${book.title}`}>Read now</Link>
            ) : (
              <Link to={`/books/${book.id}`} className="btn btn--secondary btn--sm" aria-label={`Find a copy of ${book.title}`}>Find a copy</Link>
            )}
        </div>
      </div>
    </article>
  );
}
