import { apiRequest, getStoryCollection } from './api';

// The AI Reader's passages start about this many words apart (280 words, 40 shared).
const WORDS_PER_PASSAGE = 240;
const WORDS_PER_MINUTE = 200;

/**
 * About how long a book takes to read: { bookId, minutes, pages }, or null when
 * Bookoleaf doesn't have its text. Never fails: it is only a nice-to-know.
 */
export async function getReadingLength(book) {
  try {
    if (book.categories.includes('Stories')) {
      const collection = await getStoryCollection(book.id);
      return { bookId: book.id, minutes: collection.reading_minutes, pages: null };
    }
    const entry = (await apiRequest('/ai/books')).find((item) => String(item.book_id) === book.id);
    if (entry?.mode !== 'text' || !entry.chunk_count) return null;
    const minutes = Math.max(1, Math.round((entry.chunk_count * WORDS_PER_PASSAGE) / WORDS_PER_MINUTE));
    return { bookId: book.id, minutes, pages: entry.page_count || null };
  } catch {
    return null;
  }
}
