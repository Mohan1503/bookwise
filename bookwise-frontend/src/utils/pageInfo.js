/**
 * What each public page is called and says about itself in Google and in link previews.
 * Used by the pages (browser tab) and by site-pages.js, which writes them into the built site.
 */
export const SITE_NAME = 'Bookoleaf';
export const SITE_TITLE = 'Bookoleaf: read classic books and Indian stories online';
export const SITE_DESCRIPTION =
  'Read classic books and Indian folk tales online. Bookoleaf keeps your place, reads stories aloud, and answers questions about the book you are reading.';

export const PAGES = {
  '/books': {
    title: 'Explore books',
    description: 'Browse the whole Bookoleaf catalogue: classics, Indian literature, folk tales, philosophy and more. Search by title, author or category.',
  },
  '/categories': {
    title: 'Book categories',
    description: 'Find your next book by category, from adventure and fantasy to philosophy, folk tales and Indian literature.',
  },
  '/stories': {
    title: 'Indian stories and folk tales to read online',
    description: 'Jataka tales, Vikram and the Vampire, folk tales of Bengal and the Punjab, and stories by Tagore. Read them one at a time or listen, with a Kids mode for children.',
  },
  '/ai-reader': {
    title: 'AI Reader',
    description: 'Ask questions about a book and get answers from its own pages, with page numbers. Summaries and quizzes in English and Telugu.',
  },
  '/about': {
    title: 'About',
    description: 'What Bookoleaf is and how it is built.',
  },
  '/help': {
    title: 'Help',
    description: 'How to read free books on Bookoleaf, change the background or voice, use the AI Reader and look after your account.',
  },
  '/request': {
    title: 'Request a book',
    description: 'Ask Bookoleaf to add a book you would like to read, or share an idea to make the library better.',
  },
  '/contribute': {
    title: 'Contribute a book',
    description: 'Wrote a book, or have permission to share one? Send it to Bookoleaf and be named on its page as the contributor.',
  },
  '/privacy': {
    title: 'Privacy policy',
    description: 'What Bookoleaf saves about you, why, and which other companies handle it. No ads and no visitor tracking.',
  },
  '/terms': {
    title: 'Terms of service',
    description: 'The rules for using Bookoleaf, the free online library.',
  },
};

const canRead = (book) => (book.files ?? []).some((file) => file.format?.toLowerCase() === 'pdf');

/** `book` is a normalised book (see services/api.js) or has at least title, author and files. */
export function bookPageTitle(book) {
  return `${canRead(book) ? 'Read ' : ''}${book.title} by ${book.author}${canRead(book) ? ' online' : ''}`;
}

export function storyBookPageTitle(book, storyCount) {
  return `${book.title}: ${storyCount} stories to read online`;
}

/** Whole sentences up to about `limit` characters, the length Google shows. */
export function shorten(text, limit = 160) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1)).replace(/[\s,;:–—-]+$/, '')}…`;
}
