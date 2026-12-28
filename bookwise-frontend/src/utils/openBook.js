import { readableFile } from '../services/api';

/** Where "Read now" goes: story books open as single stories, other books in the reader. */
export function readPath(book) {
  if (!readableFile(book)) return null;
  return book.categories.includes('Stories') ? `/stories/${book.id}` : `/read/${book.id}`;
}

/** Places to look for a book Bookoleaf can't offer: libraries first, then booksellers. */
export function findBookLinks(book) {
  const author = book.author === 'Unknown author' ? '' : book.author;
  const query = encodeURIComponent(`${book.title} ${author}`.trim());
  return [
    { label: 'Find in a library', url: `https://search.worldcat.org/search?q=${query}` },
    { label: 'Find on Google Books', url: `https://www.google.com/search?tbm=bks&q=${query}` },
  ];
}
