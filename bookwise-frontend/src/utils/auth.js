export const STORAGE_KEYS = {
  session: 'bookwise.session',
};

export const MIN_PASSWORD = 8;

/** Where to go after signing in: only pages of this site. */
export function safeReturn(path) {
  return path && /^\/(?![/\\])/.test(path) ? path : '';
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email ?? '').trim());
}
