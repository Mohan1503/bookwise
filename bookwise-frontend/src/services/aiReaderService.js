/**
 * AI Reader client: asks the FastAPI backend, which answers from the book's own
 * text (retrieved passages + Claude) and streams the reply as server-sent events.
 */

import { API_BASE_URL, ApiError, apiRequest, getAuthToken } from './api';

const MAX_HISTORY_TURNS = 10;
const MAX_TURN_CHARS = 8000;

/** Ids of the published books the AI Reader can answer about: those with full text. */
export async function listAiBookIds() {
  const items = await apiRequest('/ai/books');
  return new Set(items.filter((item) => item.mode === 'text').map((item) => String(item.book_id)));
}

/** The earlier conversation in the shape the API accepts. */
export function toHistory(messages) {
  return messages
    .map((message) => ({
      role: message.role,
      content: (message.role === 'user' ? message.content : messageText(message)).slice(0, MAX_TURN_CHARS),
    }))
    .filter((turn) => turn.content.trim())
    .slice(-MAX_HISTORY_TURNS);
}

/** Plain text of an assistant message made of cited segments. */
export function messageText(message) {
  return (message.segments || []).map((segment) => segment.text).join('');
}

/**
 * Ask a question about a book. Resolves when the answer has finished streaming;
 * `onEvent` receives each event: {type: 'sources'|'text'|'citations'|'done'|'error', ...}.
 * Throws ApiError when the request is refused (not signed in, rate limited, ...).
 */
export function askQuestion({ bookId, question, history = [], language = 'en', signal, onEvent }) {
  return streamEvents('/ai/ask', { book_id: bookId, question, history, language }, { signal, onEvent });
}

/**
 * Study help, streamed as the same events: `simplify`, `explain` or `translate` the given
 * `text` (on page `pageFrom`), a `followup` `question` about it (without a
 * `bookId`, for the reader's own PDF, the words `around` the text go along), or a `summary` or `quiz` of pages `pageFrom` to `pageTo` (the whole book when left out).
 */
export function studyBook({ bookId, task, language = 'en', text, around, question, history, pageFrom, pageTo, signal, onEvent }) {
  const body = { book_id: bookId, task, language, text, around, question, history, page_from: pageFrom, page_to: pageTo };
  return streamEvents('/ai/study', body, { signal, onEvent });
}

async function streamEvents(path, body, { signal, onEvent }) {
  const headers = new Headers({ 'Content-Type': 'application/json', Accept: 'text/event-stream' });
  const token = getAuthToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    try {
      const problem = await response.json();
      if (typeof problem?.detail === 'string') message = problem.detail;
    } catch {
      // Not a JSON error body; keep the generic message.
    }
    throw new ApiError(message, response.status);
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const data = buffer
        .slice(0, boundary)
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n');
      buffer = buffer.slice(boundary + 2);
      if (data) onEvent(JSON.parse(data));
      boundary = buffer.indexOf('\n\n');
    }
  }
}

/** Suggested starter questions shown under the empty chat state. */
export const suggestedQuestions = [
  'Summarise this book in three points',
  'Who are the main characters?',
  'What are the key themes?',
  'Give me a 7-day reading plan',
];

export default askQuestion;
