import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { PAGES, SITE_TITLE } from '../utils/pageInfo';

const TITLES = {
  '/wishlist': 'Your wishlist',
  '/my-books': 'My books',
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
    const title = PAGES[path]?.title ?? TITLES[path] ?? (path.startsWith('/admin') ? 'Admin' : '');
    document.title = title ? `${title} · Bookoleaf` : SITE_TITLE;
  }, [pathname]);
  return null;
}
