/**
 * Visitors can read one whole book before making an account. The book and their page are
 * remembered in this browser, and the page moves to their account when they join.
 */
import { getAuthToken, getReadingProgress, saveReadingProgress } from '../services/api';

const KEY = 'bookwise.guest.book';

export const isGuest = () => !getAuthToken();

/** The visitor's free book: { id, title, page, totalPages }, or null if they haven't opened one. */
export function guestBook() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || 'null');
    return saved?.id ? saved : null;
  } catch {
    return null;
  }
}

function save(book) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(book));
  } catch {
    // Private mode or full storage: nothing is remembered.
  }
}

export function canGuestOpen(bookId) {
  const book = guestBook();
  return !book || book.id === bookId;
}

/** Called once a book has really opened, so a failed load doesn't use up the free book. */
export function startGuestBook(bookId, title) {
  if (isGuest() && !guestBook()) save({ id: bookId, title });
}

export function saveGuestPlace(bookId, page, totalPages) {
  const book = guestBook();
  if (book?.id === bookId) save({ ...book, page, totalPages });
}

/** After signing in: keep the visitor's page, unless the account is already further on. */
export async function moveGuestPlace() {
  const book = guestBook();
  if (!book?.page || !book.totalPages) return;
  try {
    const saved = await getReadingProgress(book.id);
    if (!saved || saved.current_page < book.page) {
      await saveReadingProgress({ bookId: book.id, page: book.page, totalPages: book.totalPages });
    }
    save({ id: book.id, title: book.title });
  } catch {
    // Signing in matters more; the page stays in this browser.
  }
}
