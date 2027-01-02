/**
 * A reader's own PDFs. They are kept in this browser (IndexedDB) and never uploaded; only
 * giving a book to the library sends it. Books belong to the account that added them, so
 * two people sharing a computer each see their own.
 */
const DATABASE = 'bookoleaf-my-books';
export const MAX_PDF_MB = 100;
const COVER_WIDTH = 640;

let opening = null;

function openDatabase() {
  opening ??= new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('books', { keyPath: 'id' }).createIndex('owner', 'owner');
      request.result.createObjectStore('files'); // the PDFs, apart so listing books stays quick
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      db.onclose = () => { opening = null; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch(() => {
    opening = null;
    throw new Error('This browser won’t let us keep books on this device. A private window can cause this.');
  });
  return opening;
}

/** Run `work(books, files)` in one transaction; resolves to the request it returns, once saved. */
async function transact(mode, work) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['books', 'files'], mode);
    const request = work(transaction.objectStore('books'), transaction.objectStore('files'));
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onabort = () => reject(transaction.error?.name === 'QuotaExceededError'
      ? new Error('There isn’t enough free space on this device for that PDF.')
      : new Error('That could not be saved on this device. Please try again.'));
  });
}

export async function listMyBooks(owner) {
  const books = await transact('readonly', (store) => store.index('owner').getAll(owner));
  return books.sort((a, b) => (b.openedAt ?? b.addedAt) - (a.openedAt ?? a.addedAt));
}

async function findBook(owner, id) {
  const book = await transact('readonly', (books) => books.get(id));
  if (book?.owner === owner) return book;
  const error = new Error('This book isn’t on this device.');
  error.status = 404;
  throw error;
}

/** Change a book in one step, so quick changes can't overwrite each other. */
function changeBook(owner, id, change) {
  return transact('readwrite', (books) => {
    const request = books.get(id);
    request.onsuccess = () => {
      if (request.result?.owner === owner) books.put(change(request.result));
    };
  });
}

/** What the shelf needs from a PDF. Throws a message for the reader if it can't be opened. */
async function inspect(file) {
  const { openPdf } = await import('./pdf');
  let pdf;
  try {
    pdf = await openPdf(new Uint8Array(await file.arrayBuffer()));
  } catch (error) {
    throw new Error(error?.name === 'PasswordException'
      ? `“${file.name}” is locked with a password. Save a copy without the password, then add that.`
      : `“${file.name}” could not be opened. It may be damaged, or not really a PDF.`, { cause: error });
  }
  try {
    const first = await pdf.getPage(1);
    const viewport = first.getViewport({ scale: COVER_WIDTH / first.getViewport({ scale: 1 }).width });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await first.render({ canvas, viewport }).promise;
    const cover = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.85); });
    const { info } = await pdf.getMetadata().catch(() => ({ info: {} }));
    return { cover, totalPages: pdf.numPages, hasText: await containsText(pdf), author: (info?.Author ?? '').trim().slice(0, 255) };
  } catch (error) {
    throw new Error(`The first page of “${file.name}” could not be shown, so it was not added.`, { cause: error });
  } finally {
    pdf.loadingTask.destroy().catch(() => {});
  }
}

/** Scanned books are pictures of pages, which can't be read aloud or highlighted. */
async function containsText(pdf) {
  const middle = Math.ceil(pdf.numPages / 2);
  const sample = new Set([1, 2, 3, 4, 5, middle, middle + 1, pdf.numPages].filter((page) => page <= pdf.numPages));
  let letters = 0;
  for (const number of sample) {
    const { items } = await (await pdf.getPage(number)).getTextContent();
    letters += items.reduce((sum, item) => sum + (item.str?.match(/\p{L}/gu)?.length ?? 0), 0);
    if (letters > 40) return true;
  }
  return false;
}

const titleFrom = (fileName) => fileName.replace(/\.pdf$/i, '').replace(/[_\s]+/g, ' ').trim().slice(0, 255) || 'My book';

/** Add a PDF from this device. Resolves to the saved book. */
export async function addMyBook(owner, file) {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) throw new Error(`“${file.name}” is not a PDF.`);
  if (file.size > MAX_PDF_MB * 1024 * 1024) throw new Error(`“${file.name}” is too big. A PDF can be up to ${MAX_PDF_MB} MB.`);
  const same = (await listMyBooks(owner)).find((book) => book.fileName === file.name && book.size === file.size);
  if (same) throw new Error(`“${same.title}” is already in your books.`);
  const details = await inspect(file);
  const book = {
    id: crypto.randomUUID(), owner, title: titleFrom(file.name), fileName: file.name, size: file.size,
    addedAt: Date.now(), openedAt: null, page: null, bookmarks: [], highlights: [], ...details,
  };
  await transact('readwrite', (books, files) => {
    files.put(new Blob([file], { type: 'application/pdf' }), book.id);
    return books.put(book);
  });
  // Ask the browser not to clear these files when the device runs low on space.
  navigator.storage?.persist?.().catch(() => {});
  return book;
}

export function renameMyBook(owner, id, { title, author }) {
  return changeBook(owner, id, (book) => ({ ...book, title: title.trim() || book.title, author: author.trim() }));
}

export async function removeMyBook(owner, id) {
  await findBook(owner, id);
  await transact('readwrite', (books, files) => {
    books.delete(id);
    files.delete(id);
  });
}

/** Used when an account is deleted. */
export async function removeAllMyBooks(owner) {
  for (const book of await listMyBooks(owner)) await removeMyBook(owner, book.id);
}

/** A book with its PDF and cover as files, ready for the Contribute form. */
export async function myBookForGiving(owner, id) {
  const book = await findBook(owner, id);
  const pdf = await transact('readonly', (books, files) => files.get(id));
  return {
    ...book,
    pdfFile: new File([pdf], book.fileName.replace(/(\.pdf)?$/i, '.pdf'), { type: 'application/pdf' }),
    coverFile: new File([book.cover], 'cover.jpg', { type: 'image/jpeg' }),
  };
}

/** The same functions the reader uses for library books (services/api.js), for one reader's own. */
export function myBookStore(owner) {
  const annotate = async (bookId, kind, change) => {
    await changeBook(owner, bookId, (book) => ({ ...book, [kind]: change(book[kind]) }));
  };
  return {
    async getBook(id) {
      const book = await findBook(owner, id);
      return { ...book, files: [{ id: 'pdf', format: 'pdf' }] };
    },
    async getReadingProgress(id) {
      return { current_page: (await findBook(owner, id)).page };
    },
    async downloadBookFile(id) {
      const file = await transact('readonly', (books, files) => files.get(id));
      if (!file) throw new Error('This PDF is no longer on this device. Remove it from My books, then add it again.');
      return new Uint8Array(await file.arrayBuffer());
    },
    saveReadingProgress({ bookId, page, totalPages }) {
      return changeBook(owner, bookId, (book) => ({ ...book, page, totalPages, openedAt: Date.now() }));
    },
    async getBookAnnotations(id) {
      const { bookmarks, highlights } = await findBook(owner, id);
      return { bookmarks, highlights };
    },
    async saveBookmark({ bookId, page }) {
      const bookmark = { id: crypto.randomUUID(), page_number: page };
      await annotate(bookId, 'bookmarks', (items) => [...items.filter((item) => item.page_number !== page), bookmark]
        .sort((a, b) => a.page_number - b.page_number));
      return bookmark;
    },
    deleteBookmark(id, bookId) {
      return annotate(bookId, 'bookmarks', (items) => items.filter((item) => item.id !== id));
    },
    async createHighlight({ bookId, page, text, color, rects }) {
      const highlight = { id: crypto.randomUUID(), page_number: page, text, color, rects, note: null };
      await annotate(bookId, 'highlights', (items) => [...items, highlight]);
      return highlight;
    },
    async updateHighlight(id, changes, bookId) {
      await annotate(bookId, 'highlights', (items) => items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
      return (await findBook(owner, bookId)).highlights.find((item) => item.id === id);
    },
    deleteHighlight(id, bookId) {
      return annotate(bookId, 'highlights', (items) => items.filter((item) => item.id !== id));
    },
  };
}
