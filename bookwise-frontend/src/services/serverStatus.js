/**
 * The free API server sleeps when nobody has used the site for a while and takes up to a minute
 * to wake. Requests keep trying during that time, and `ServerNotice` tells the reader why.
 */
const SLOW_MS = 4000; // waiting longer than this shows the notice
const GIVE_UP_MS = 90_000;
const ATTEMPT_MS = 30_000;
const AWAKE_MS = 5 * 60_000;
const ASLEEP = new Set([502, 503, 504]);

const listeners = new Set();
let slowRequests = 0;
let lastAnswer = 0;

export const isWaking = () => slowRequests > 0;
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function changeSlow(by) {
  slowRequests += by;
  listeners.forEach((listener) => listener());
}

const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Run `send(signal)` (a fetch that is safe to repeat) until the server answers it. */
export async function whenAwake(send) {
  const started = Date.now();
  let slow = false;
  const timer = setTimeout(() => { slow = true; changeSlow(1); }, SLOW_MS);
  try {
    for (let attempt = 0; ; attempt += 1) {
      if (navigator.onLine === false) throw new Error('You appear to be offline. Check your connection and try again.');
      try {
        const response = await send(AbortSignal.timeout(ATTEMPT_MS));
        if (!ASLEEP.has(response.status)) {
          lastAnswer = Date.now();
          return response;
        }
      } catch {
        // No answer. A sleeping server's error page also lands here, because the browser
        // hides replies that lack the API's cross-site headers.
      }
      if (Date.now() - started > GIVE_UP_MS) {
        throw new Error('The library is not answering right now. Please refresh the page in a minute.');
      }
      await pause(Math.min(1000 * (attempt + 1), 4000));
    }
  } finally {
    clearTimeout(timer);
    if (slow) changeSlow(-1);
  }
}

export const recentlyAwake = () => Date.now() - lastAnswer < AWAKE_MS;
export const noteAnswer = () => { lastAnswer = Date.now(); };
