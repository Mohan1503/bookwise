import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useDialogKeys } from '../reader/useDialogKeys';
import BrandMark from './BrandMark';
import './ReaderGuide.css';

const MESSAGES = {
  bookmark: ['Keep your bookmarks', 'With a free account your bookmarks are saved and wait for you on any device.'],
  highlight: ['Keep your highlights', 'With a free account you can highlight sentences and add your own notes.'],
  study: ['Ask the AI about this book', 'A free account lets you get summaries, quizzes, simple explanations and Telugu translations.'],
  finished: ['You finished the book!', 'Create a free account to choose your next one. Every book in the library opens, and your place is always saved.'],
};

/** Links to sign up or sign in that come back to this page. */
export function JoinLinks({ className = 'guide__actions' }) {
  const { pathname, search } = useLocation();
  const back = `?returnTo=${encodeURIComponent(pathname + search)}`;
  return (
    <div className={className}>
      <Link to={`/signup${back}`} className="guide__btn guide__btn--main">Create free account</Link>
      <Link to={`/login${back}`} className="guide__btn">Sign in</Link>
    </div>
  );
}

/** Asks a visitor to join when they reach for something that needs an account. */
export default function JoinPrompt({ reason, onClose }) {
  const ref = useRef(null);
  useDialogKeys(ref, (key) => { if (key === 'Escape') onClose(); });
  useEffect(() => { ref.current?.querySelector('a')?.focus(); }, []);
  const [title, text] = MESSAGES[reason];
  return (
    <div className="guide guide--join">
      <button type="button" className="guide__shade" onClick={onClose} tabIndex={-1} aria-label="Close" />
      <div className="guide__card" ref={ref} role="dialog" aria-modal="true" aria-labelledby="join-title">
        <button type="button" className="guide__close" onClick={onClose} aria-label="Keep reading"><X size={18} /></button>
        <span className="guide__mark" aria-hidden="true"><BrandMark /></span>
        <h2 id="join-title">{title}</h2>
        <p>{text}</p>
        <JoinLinks />
      </div>
    </div>
  );
}
