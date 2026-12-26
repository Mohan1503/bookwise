import './Skeleton.css';

const times = (count, render) => Array.from({ length: count }, (_, index) => render(index));

/** One shimmering block; size it with `className` or `style`. */
export function Skeleton({ className = '', style }) {
  return <span className={`skeleton ${className}`} style={style} aria-hidden="true" />;
}

/** Placeholders shaped like BookCard, for a `.grid--books` grid. */
export function BookCardSkeletons({ count = 4 }) {
  return times(count, (index) => (
    <div className="skeleton-card" key={index} aria-hidden="true">
      <Skeleton className="skeleton-card__cover" />
      <div className="skeleton-card__body">
        <Skeleton style={{ width: '45%' }} />
        <Skeleton style={{ width: '85%', height: '1.2rem' }} />
        <Skeleton style={{ width: '60%', height: '2rem' }} />
      </div>
    </div>
  ));
}

/** Placeholders shaped like CategoryCard; `preview` adds the row of small covers. */
export function CategorySkeletons({ count = 8, preview = false }) {
  return times(count, (index) => (
    <div className="skeleton-card skeleton-card--category" key={index} aria-hidden="true">
      <div className="skeleton-card__row">
        <Skeleton style={{ width: 46, height: 46 }} />
        <div className="skeleton-card__lines">
          <Skeleton style={{ width: '60%', height: '1.1rem' }} />
          <Skeleton />
          <Skeleton style={{ width: '75%' }} />
        </div>
      </div>
      {preview ? (
        <div className="skeleton-card__row">
          {times(3, (cover) => <Skeleton key={cover} style={{ width: 62, height: 83 }} />)}
        </div>
      ) : null}
    </div>
  ));
}

/** The book page while its book loads. */
export function BookDetailsSkeleton() {
  return (
    <div className="container section section--tight" role="status" aria-label="Loading book">
      <Skeleton style={{ width: 110, marginBottom: 28 }} />
      <div className="details__layout">
        <Skeleton className="skeleton-details__cover" />
        <div className="skeleton-card__lines skeleton-details__lines">
          <Skeleton style={{ width: 90, height: '1.6rem' }} />
          <Skeleton style={{ width: '75%', height: '2.8rem' }} />
          <Skeleton style={{ width: '35%' }} />
          <Skeleton style={{ marginTop: 20 }} />
          <Skeleton />
          <Skeleton style={{ width: '80%' }} />
          <Skeleton style={{ height: 92, marginTop: 20 }} />
          <Skeleton style={{ width: '60%', height: '3rem', marginTop: 20 }} />
        </div>
      </div>
    </div>
  );
}
