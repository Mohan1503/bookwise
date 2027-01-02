import { useEffect, useRef } from 'react';
import { Languages, Lightbulb, Sparkles } from 'lucide-react';
import './SelectionMenu.css';

/** A small floating menu that closes on Escape or a click elsewhere. */
export default function Popover({ x, y, onClose, label, children }) {
  const ref = useRef(null);
  useEffect(() => {
    function handlePointer(event) {
      if (ref.current && !ref.current.contains(event.target)) onClose();
    }
    function handleKey(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);
  const left = Math.min(Math.max(x, 140), window.innerWidth - 140);
  const below = y < 120;
  return (
    <div
      ref={ref}
      className={`reader__popover${below ? ' is-below' : ''}`}
      style={{ left, top: below ? y + 28 : y - 10 }}
      role="dialog"
      aria-label={label}
    >
      {children}
    </div>
  );
}

/** AI help with the selected text. Pressing a button must not clear the selection first. */
export function StudyActions({ onPick }) {
  return (
    <div className="reader__study-actions" onMouseDown={(event) => event.preventDefault()}>
      <button type="button" onClick={() => onPick('simplify')} title="Rewrite this in easy words"><Sparkles size={14} aria-hidden="true" /> Simple</button>
      <button type="button" onClick={() => onPick('explain')}><Lightbulb size={14} aria-hidden="true" /> Explain</button>
      <button type="button" onClick={() => onPick('translate')}><Languages size={14} aria-hidden="true" /> Telugu</button>
    </div>
  );
}
