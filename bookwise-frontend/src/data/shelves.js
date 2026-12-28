/**
 * The kinds of book on Explore. A book's kind comes from its categories, so a
 * newly added book lands on the right shelf by itself.
 */
export const SHELVES = [
  { id: 'novels', name: 'Novels', note: 'One long story to get lost in: mystery, romance, horror, adventure and more.' },
  { id: 'stories', name: 'Stories', note: 'Folk tales and short stories you can finish in one sitting.' },
  { id: 'self-motivation', name: 'Self motivation', note: 'Books on good habits, confidence, money and a calmer mind.' },
  { id: 'poetry-ideas', name: 'Poetry, ideas and lives', note: 'Poems, philosophy and the lives of remarkable people.' },
];

const STORY = ['Stories', 'Folk Tales'];
const NOVEL = ['Fiction', 'Romance', 'Mystery', 'Thriller', 'Horror', 'Fantasy', 'Adventure', 'Science Fiction', "Children's"];
const MOTIVATION = ['Personal Development', 'Finance', 'Psychology'];
// Short-story collections that are only tagged as fiction.
const STORY_SLUGS = ['malgudi-days'];

export function shelfOf(book) {
  const has = (names) => book.categories.some((name) => names.includes(name));
  if (has(STORY) || STORY_SLUGS.includes(book.slug)) return 'stories';
  if (has(NOVEL)) return 'novels';
  if (has(MOTIVATION)) return 'self-motivation';
  return 'poetry-ideas';
}
