/**
 * Shared navigation configuration.
 *
 * The navbar renders `primaryLinks`, the footer renders `footerColumns`.
 * Icon names map to Lucide React components and are resolved in the
 * components themselves so this file stays free of JSX.
 */

export const primaryLinks = [
  { label: 'Home', to: '/', icon: 'Home' },
  { label: 'Explore Books', to: '/books', icon: 'Compass' },
  { label: 'Categories', to: '/categories', icon: 'LayoutGrid' },
  { label: 'Stories', to: '/stories', icon: 'Sparkle' },
  { label: 'AI Reader', to: '/ai-reader', icon: 'Sparkles' },
  { label: 'Contribute', to: '/contribute', icon: 'HandHeart' },
];

export const accountLinks = [
  { label: 'Wishlist', to: '/wishlist', icon: 'Heart' },
  { label: 'Profile', to: '/profile', icon: 'User' },
];

export const footerColumns = [
  {
    title: 'Explore',
    links: [
      { label: 'Home', to: '/' },
      { label: 'All Books', to: '/books' },
      { label: 'Categories', to: '/categories' },
      { label: 'AI Reader', to: '/ai-reader' },
      { label: 'Wishlist', to: '/wishlist' },
      { label: 'About Bookoleaf', to: '/about' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Login', to: '/login' },
      { label: 'Sign up', to: '/signup' },
      { label: 'My books', to: '/my-books' },
      { label: 'Profile', to: '/profile' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Request a book', to: '/request' },
      { label: 'Contribute a book', to: '/contribute' },
      { label: 'Help', to: '/help' },
    ],
  },
];

export const legalLinks = [
  { label: 'Privacy policy', to: '/privacy' },
  { label: 'Terms of service', to: '/terms' },
];
