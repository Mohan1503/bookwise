export const STORAGE_KEYS = {
  session: 'bookwise.session',
};

export const MIN_PASSWORD = 8;

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email ?? '').trim());
}
