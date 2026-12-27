import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import useApiData from '../hooks/useApiData';
import { searchBooks } from '../services/api';
import BookCard from './BookCard';
import { BookCardSkeletons } from './Skeleton';

const TABS = [
  { sort: 'popular', label: 'Popular' },
  { sort: 'newest', label: 'Recently added' },
  { sort: 'rating', label: 'Highest rated' },
];

/** One row of books on Home that switches between popular, new and highest rated. */
export default function BookPicks() {
  const [sort, setSort] = useState(TABS[0].sort);
  const books = useApiData(() => searchBooks({ sort, size: 4 }), [sort]);

  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <div className="section-head__text">
            <span className="eyebrow">Reader favourites</span>
            <h2 className="section-title">What to read next</h2>
          </div>
          <Link to={`/books?sort=${sort}`} className="btn btn--secondary">
            See all <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="home-tabs" role="group" aria-label="Show books by">
          {TABS.map((tab) => (
            <button key={tab.sort} type="button" className="home-tab" aria-pressed={tab.sort === sort} onClick={() => setSort(tab.sort)}>
              {tab.label}
            </button>
          ))}
        </div>
        {books.error ? <p role="alert">{books.error}</p> : null}
        <div className="grid grid--books home-row" aria-busy={books.loading}>
          {books.data ? books.data.items.map((book) => <BookCard key={book.id} book={book} />) : null}
          {!books.data && books.loading ? <BookCardSkeletons count={4} /> : null}
        </div>
      </div>
    </section>
  );
}
