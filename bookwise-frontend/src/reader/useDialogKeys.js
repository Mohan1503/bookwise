import { useEffect, useRef } from 'react';

/**
 * Keyboard behaviour for a dialog over the reader: Escape closes it, Tab stays inside, and
 * the reader's own shortcuts (arrows, B, space) don't run underneath.
 */
export function useDialogKeys(ref, onKey) {
  const handler = useRef(onKey);
  useEffect(() => { handler.current = onKey; });
  useEffect(() => {
    const before = document.activeElement;
    function handleKey(event) {
      event.stopPropagation();
      if (event.key === 'Tab') {
        const items = [...(ref.current?.querySelectorAll('a[href], button:not(:disabled)') ?? [])];
        if (!items.length) return;
        const at = items.indexOf(document.activeElement);
        const next = event.shiftKey ? (at <= 0 ? items.length - 1 : at - 1) : (at + 1) % items.length;
        event.preventDefault();
        items[next].focus();
        return;
      }
      handler.current(event.key);
    }
    window.addEventListener('keydown', handleKey, true);
    return () => {
      window.removeEventListener('keydown', handleKey, true);
      before?.focus?.();
    };
  }, [ref]);
}
