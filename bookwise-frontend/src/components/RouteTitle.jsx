import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SITE_TITLE } from '../hooks/useDocumentTitle';

const TITLES = {
  '/books': 'Explore books',
  '/categories': 'Categories',
  '/stories': 'Stories',
  '/ai-reader': 'AI Reader',
  '/about': 'About',
  '/wishlist': 'Your wishlist',
  '/cart': 'Your cart',
  '/profile': 'Your profile',
  '/login': 'Sign in',
  '/signup': 'Create an account',
  '/admin/login': 'Superadmin sign in',
};

/** Names the browser tab for each route. Pages about one book add its title once it loads. */
export default function RouteTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '');
    const title = TITLES[path] ?? (path.startsWith('/admin') ? 'Admin' : '');
    document.title = title ? `${title} · Bookoleaf` : SITE_TITLE;
  }, [pathname]);
  return null;
}
