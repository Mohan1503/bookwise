export const STORAGE_KEYS = {
  session: 'bookwise.session',
};

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email ?? '').trim());
}
