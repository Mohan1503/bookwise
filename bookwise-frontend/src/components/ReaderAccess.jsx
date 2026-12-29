import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { canGuestOpen, guestBook } from '../reader/guest';
import BrandMark from './BrandMark';
import { JoinLinks } from './JoinPrompt';
import './ReaderGuide.css';

/** Readers open any book. A visitor opens one, then is asked to join. */
export default function ReaderAccess({ children }) {
  const { isAuthenticated } = useAuth();
  const { id, bookId } = useParams();
  return isAuthenticated || canGuestOpen(id ?? bookId) ? children : <FreeBookUsed />;
}

/** A book that visitors can't try (not marked as public domain). */
export function FreeBookNeedsAccount({ title }) {
  return (
    <main className="guide-page">
      <div className="guide__card">
        <span className="guide__mark" aria-hidden="true"><BrandMark /></span>
        <h1>Sign in to read {title ?? 'this book'}</h1>
        <p>This one needs a free account.</p>
        <JoinLinks />
        <p className="guide__more"><Link to="/books">Browse books</Link></p>
      </div>
    </main>
  );
}

function FreeBookUsed() {
  const book = guestBook();
  useDocumentTitle('Create a free account');
  return (
    <main className="guide-page">
      <div className="guide__card">
        <span className="guide__mark" aria-hidden="true"><BrandMark /></span>
        <h1>Ready for another book?</h1>
        <p>
          You opened <strong>{book.title}</strong> as your free try. Create an account to read this one and every other
          book here. It costs nothing, and your page moves with you.
        </p>
        <JoinLinks />
        <p className="guide__more">
          <Link to={`/read/${book.id}`}>Go back to {book.title}</Link>
          <Link to="/books">Browse books</Link>
        </p>
      </div>
    </main>
  );
}
