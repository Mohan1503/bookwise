// Bookoleaf's own copies of book covers: src/assets/covers/<book slug>.webp.
// A cover uploaded in the admin portal is used instead of these.
const files = import.meta.glob('../assets/covers/*.webp', { eager: true, query: '?url', import: 'default' });

export function ownCover(slug) {
  return files[`../assets/covers/${slug}.webp`] || '';
}
