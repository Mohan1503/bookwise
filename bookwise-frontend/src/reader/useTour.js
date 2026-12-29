import { useCallback, useEffect, useState } from 'react';

const key = (name) => `bookwise.tour.${name}`;

function hasSeen(name) {
  try {
    return window.localStorage.getItem(key(name)) !== null;
  } catch {
    return true; // can't remember it, so don't show it on every visit
  }
}

/** A guide that opens by itself the first time, and again whenever `start` is called. */
export function useTour(name, ready) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!ready || hasSeen(name)) return undefined;
    const timer = window.setTimeout(() => setOpen(true), 900);
    return () => window.clearTimeout(timer);
  }, [name, ready]);
  const start = useCallback(() => setOpen(true), []);
  const close = useCallback(() => {
    try {
      window.localStorage.setItem(key(name), '1');
    } catch {
      // Not remembered.
    }
    setOpen(false);
  }, [name]);
  return { open, start, close };
}
