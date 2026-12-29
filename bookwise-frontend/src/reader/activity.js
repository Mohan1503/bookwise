import { getAuthToken, recordReading } from '../services/api';

const MAX_PAGES_AT_ONCE = 10; // a bigger jump is the slider or contents, not reading
const recordedStories = new Set();

/** Today's date where the reader is, as YYYY-MM-DD. */
export function localToday(now = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Pages read by moving from one page to another: 0 if the reader hasn't moved. */
export function pagesBetween(from, to) {
  if (from === to) return 0;
  const turned = to - from;
  return turned > 0 && turned <= MAX_PAGES_AT_ONCE ? turned : 1;
}

/** Add to today's reading. The streak is a bonus, so a failure never disturbs the reader. */
export function trackReading({ pages, finishedBookId = null }) {
  if (!getAuthToken()) return Promise.resolve(); // visitors have no streak
  return recordReading({ day: localToday(), pages, bookId: finishedBookId }).catch(() => {});
}

/** Count a finished story once a day; a minute of reading is about a page. */
export function trackStory({ bookId, position, minutes }) {
  const key = `${localToday()}/${bookId}/${position}`;
  if (recordedStories.has(key)) return;
  recordedStories.add(key);
  trackReading({ pages: Math.min(200, Math.max(1, minutes || 1)) });
}
