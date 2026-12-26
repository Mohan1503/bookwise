import { Clock } from 'lucide-react';
import useApiData from '../hooks/useApiData';
import { getReadingLength } from '../services/readingLength';

function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 30) / 2;
  return `${String(hours).replace('.5', '½').replace(/^0/, '')} hr`;
}

/** "Reading time" for the book page's facts list; nothing when the text isn't known. */
export default function ReadingTime({ book }) {
  const length = useApiData(() => getReadingLength(book), [book.id]).data;
  if (!length || length.bookId !== book.id) return null;
  return (
    <div>
      <dt><Clock size={15} aria-hidden="true" /> Reading time</dt>
      <dd>
        About {formatMinutes(length.minutes)}
        {length.pages ? <small> · {length.pages} pages</small> : null}
      </dd>
    </div>
  );
}
