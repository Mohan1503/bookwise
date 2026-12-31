import { Link } from 'react-router-dom';
import './LibraryInvite.css';

/** A strip that invites readers to ask for a book or give one. */
export default function LibraryInvite({ title = 'Help the library grow' }) {
  return (
    <aside className="library-invite">
      <div>
        <h2>{title}</h2>
        <p>Ask for a book you miss, or contribute one of your own and be named on its page.</p>
      </div>
      <div className="library-invite__actions">
        <Link to="/request" className="btn btn--secondary">Request a book</Link>
        <Link to="/contribute" className="btn btn--primary">Contribute a book</Link>
      </div>
    </aside>
  );
}
