import { useEffect } from 'react';

export const SITE_TITLE = 'Bookoleaf — Read smarter. Discover more.';

/** Name the browser tab "<title> · Bookoleaf"; nothing changes while title is empty. */
export function useDocumentTitle(title) {
  useEffect(() => {
    if (title) document.title = `${title} · Bookoleaf`;
  }, [title]);
}
