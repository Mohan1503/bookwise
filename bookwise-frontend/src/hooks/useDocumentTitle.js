import { useEffect } from 'react';

/** Name the browser tab "<title> · Bookoleaf"; nothing changes while title is empty. */
export function useDocumentTitle(title) {
  useEffect(() => {
    if (title) document.title = `${title} · Bookoleaf`;
  }, [title]);
}
