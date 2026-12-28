import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import BookCover from './BookCover';
import { Skeleton } from './Skeleton';
import useApiData from '../hooks/useApiData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { listReadingProgress, readableFile } from '../services/api';
import './ContinueReading.css';

const SHOWN = 3;

/** Whether the reader can still open this book (it may have been unpublished since). */
function canContinue({ book, progress_percent: percent }) {
  return Boolean(book) && percent < 100
    && book.status === 'PUBLISHED' && book.visibility === 'PUBLIC' && Boolean(readableFile(book));
}

/**
 * The signed-in reader's unfinished books, most recently read first. Shows nothing
 * when there are none, or if progress can't be loaded: the rest of Home still works.
 */
export default function ContinueReading() {
  const progress = useApiData(listReadingProgress);
  const items = (progress.data ?? []).filter(canContinue).slice(0, SHOWN);
  // How many books showed last time: holds the space while loading, so Home doesn't jump.
  const [lastCount, setLastCount] = useLocalStorage('bookwise.continue.count', 0);
  const count = items.length;
  const loaded = Boolean(progress.data);
  useEffect(() => {
    if (loaded) setLastCount(count);
  }, [loaded, count, setLastCount]);
  const placeholders = !loaded && progress.loading ? Math.min(Number(lastCount) || 0, SHOWN) : 0;
  if (!count && !placeholders) return null;

  return (
    <section className="section section--tight continue" aria-labelledby="continue-title">
      <div className="container">
        <div className="section-head">
          <div className="section-head__text">
            <span className="eyebrow">Pick up where you left off</span>
            <h2 className="section-title" id="continue-title">Continue reading</h2>
          </div>
          <Link to="/profile" className="btn btn--secondary">
            Your reading <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <ul className="continue__list" aria-busy={placeholders > 0}>
          {Array.from({ length: placeholders }, (_, index) => (
            <li key={index} aria-hidden="true"><Skeleton className="continue__placeholder" /></li>
          ))}
          {items.map(({ id, book, current_page: page, progress_percent: percent }) => (
            <li key={id}>
              <Link to={`/read/${book.id}`} className="continue__card">
                <span className="continue__cover"><BookCover book={book} /></span>
                <span className="continue__body">
                  <span className="continue__title">{book.title}</span>
                  <span className="continue__author">{book.author}</span>
                  <span className="continue__place">
                    <span>{page ? `Page ${page}` : 'Just started'}</span>
                    <strong>{percent}%</strong>
                  </span>
                  <span className="continue__bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
                  <span className="continue__cta">Continue <ArrowRight size={14} aria-hidden="true" /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
