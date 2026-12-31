import { HandHeart } from 'lucide-react';
import useApiData from '../hooks/useApiData';
import { getContributor } from '../services/api';

/** Thanks the reader who contributed this book, if one did. */
export default function BookContributor({ bookId }) {
  const { data } = useApiData(() => getContributor(bookId), [bookId]);
  if (!data) return null;
  return (
    <p className="details__contributor">
      <HandHeart size={17} aria-hidden="true" /> <span>Contributed by <strong>{data}</strong></span>
    </p>
  );
}
