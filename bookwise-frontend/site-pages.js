/**
 * Build step: an HTML file for every public page, plus sitemap.xml and robots.txt.
 *
 * Google and WhatsApp read a page's HTML before (or without) running the app, and the API may
 * be asleep when they do. So each page carries its own title, description, preview picture and
 * a plain version of its content, which the app replaces as soon as it starts.
 *
 * The catalogue comes from VITE_API_URL. Without it the build has the fixed pages only. If the
 * API cannot be reached, a build on Vercel fails, so the last good site stays live; elsewhere
 * it still succeeds with the fixed pages. New books appear after the next deploy.
 */
import { existsSync } from 'node:fs';
import {
  bookPageTitle, PAGES, shorten, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, storyBookPageTitle,
} from './src/utils/pageInfo.js';

const SITE_URL = 'https://bookoleaf.vercel.app';
// A push restarts the API too, and it answers with quick errors until it is back.
const KEEP_TRYING_MS = 5 * 60_000;
const PRIVATE_PATHS = ['/admin', '/wishlist', '/my-books', '/profile', '/login', '/signup', '/forgot-password', '/reset-password', '/read/'];

// Google takes the site's name and logo in its results from the home page's data.
const SITE_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: SITE_NAME, alternateName: 'bookoleaf.vercel.app', url: `${SITE_URL}/` },
    { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/`, logo: `${SITE_URL}/icon-512.png` },
  ],
};

const escape = (text) => String(text ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function getJson(url) {
  const giveUpAt = Date.now() + KEEP_TRYING_MS;
  for (;;) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(25_000) });
      if (!response.ok) throw new Error(`${response.status} from ${url}`);
      return await response.json();
    } catch (error) {
      if (Date.now() > giveUpAt) throw error;
      await wait(5000);
    }
  }
}

const withAuthor = (book) => ({
  ...book,
  author: (book.authors ?? []).map((author) => author.name).join(', ') || 'Unknown author',
});

async function loadCatalogue(api) {
  const books = [];
  for (let page = 1; ; page += 1) {
    const result = await getJson(`${api}/books?size=100&page=${page}`);
    books.push(...result.items.map(withAuthor));
    if (!result.items.length || books.length >= result.total) break;
  }
  const { collections } = await getJson(`${api}/stories`);
  const storyBooks = await Promise.all(collections.map(async ({ book }) => {
    const { stories } = await getJson(`${api}/stories/${book.id}`);
    return { book: withAuthor(book), stories };
  }));
  return { books, storyBooks };
}

function previewImage(book, api) {
  if (book.cover_image_path) return `${api}/books/${book.id}/cover`;
  if (existsSync(new URL(`./public/previews/${book.slug}.jpg`, import.meta.url))) return `${SITE_URL}/previews/${book.slug}.jpg`;
  if (book.isbn) return `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(book.isbn)}-L.jpg`;
  return '';
}

const link = (path, text) => `<a href="${path}">${escape(text)}</a>`;
const list = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;

function describePages({ books, storyBooks }, api) {
  const bookLinks = list(books.map((book) => `${link(`/books/${book.id}`, book.title)} by ${escape(book.author)}`));
  const storyLinks = list(storyBooks.map(({ book, stories }) => `${link(`/stories/${book.id}`, book.title)} (${stories.length} stories)`));
  const sections = Object.entries(PAGES).map(([path, page]) => link(path, page.title));
  const extra = { '/books': bookLinks, '/stories': storyLinks };

  return [
    { path: '/', title: SITE_TITLE, description: SITE_DESCRIPTION, data: SITE_DATA, content: list(sections) + (books.length ? bookLinks : '') },
    ...Object.entries(PAGES).map(([path, page]) => ({
      path,
      title: `${page.title} · ${SITE_NAME}`,
      heading: page.title,
      description: page.description,
      content: extra[path] && (path === '/books' ? books : storyBooks).length ? extra[path] : '',
    })),
    ...books.map((book) => ({
      path: `/books/${book.id}`,
      title: `${bookPageTitle(book)} · ${SITE_NAME}`,
      heading: book.title,
      description: shorten(book.description) || `${book.title} by ${book.author} on ${SITE_NAME}.`,
      text: book.description,
      byline: `by ${book.author}`,
      image: previewImage(book, api),
      type: 'book',
      changed: book.updated_at,
      data: {
        '@context': 'https://schema.org',
        '@type': 'Book',
        name: book.title,
        author: (book.authors ?? []).map((author) => ({ '@type': 'Person', name: author.name })),
        inLanguage: book.language || 'en',
        url: `${SITE_URL}/books/${book.id}`,
        ...(book.isbn ? { isbn: book.isbn } : {}),
        ...(book.description ? { description: book.description } : {}),
      },
      content: book.categories?.length ? `<p>${escape(book.categories.map((category) => category.name).join(', '))}</p>` : '',
    })),
    ...storyBooks.map(({ book, stories }) => ({
      path: `/stories/${book.id}`,
      title: `${storyBookPageTitle(book, stories.length)} · ${SITE_NAME}`,
      heading: book.title,
      description: shorten(`Read ${stories.slice(0, 3).map((story) => story.title).join(', ')} and more. ${book.description ?? ''}`),
      text: book.description,
      byline: `by ${book.author}`,
      image: previewImage(book, api),
      changed: book.updated_at,
      content: list(stories.map((story) => `<strong>${escape(story.title)}</strong> ${escape(story.excerpt)}`)),
    })),
  ];
}

function headTags(page) {
  const image = page.image || `${SITE_URL}/previews/site.jpg`;
  const large = image.startsWith(`${SITE_URL}/previews/`);
  const tags = [
    `<link rel="canonical" href="${SITE_URL}${page.path}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="${page.type ?? 'website'}" />`,
    `<meta property="og:url" content="${SITE_URL}${page.path}" />`,
    `<meta property="og:title" content="${escape(page.title)}" />`,
    `<meta property="og:description" content="${escape(page.description)}" />`,
    `<meta property="og:image" content="${escape(image)}" />`,
    ...(large ? ['<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />'] : []),
    `<meta name="twitter:card" content="${large ? 'summary_large_image' : 'summary'}" />`,
  ];
  if (page.data) tags.push(`<script type="application/ld+json">${JSON.stringify(page.data).replace(/</g, '\\u003c')}</script>`);
  return tags.join('\n    ');
}

function writePage(template, page) {
  const body = [
    '<main class="container section">',
    `<h1>${escape(page.heading ?? SITE_NAME)}</h1>`,
    page.byline ? `<p>${escape(page.byline)}</p>` : '',
    `<p>${escape(page.text || page.description)}</p>`,
    page.content,
    '</main>',
  ].join('');
  // Functions as replacements: titles may contain "$".
  return template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(page.title)}</title>\n    ${headTags(page)}`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, () => `<meta name="description" content="${escape(page.description)}" />`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}

function sitemap(pages) {
  const urls = pages.map((page) => {
    const changed = page.changed ? `<lastmod>${page.changed.slice(0, 10)}</lastmod>` : '';
    return `  <url><loc>${SITE_URL}${page.path}</loc>${changed}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export default function sitePages({ apiUrl }) {
  return {
    name: 'site-pages',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (!index) this.error('site-pages: index.html is missing from the build');
      const template = String(index.source);
      const api = /^https?:\/\//.test(apiUrl ?? '') ? apiUrl.replace(/\/$/, '') : '';

      let catalogue = { books: [], storyBooks: [] };
      if (api) {
        try {
          catalogue = await loadCatalogue(api);
        } catch (error) {
          // On Vercel, stop: the site that is live now, with its book pages, stays up.
          if (process.env.VERCEL) this.error(`site-pages: the catalogue could not be loaded (${error.message})`);
          this.warn(`site-pages: no book pages this time, the catalogue could not be loaded (${error.message})`);
        }
      }
      const pages = describePages(catalogue, api);
      const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });

      // Addresses without a file of their own (the reader, new books, admin) get the plain app.
      emit('app.html', template);
      index.source = writePage(template, pages[0]);
      for (const page of pages.slice(1)) emit(`${page.path.slice(1)}/index.html`, writePage(template, page));
      emit('sitemap.xml', sitemap(pages));
      emit('robots.txt', `User-agent: *\n${PRIVATE_PATHS.map((path) => `Disallow: ${path}`).join('\n')}\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
      this.info?.(`site-pages: ${pages.length} pages, ${catalogue.books.length} books`);
    },
  };
}
