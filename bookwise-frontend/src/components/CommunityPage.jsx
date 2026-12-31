import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './CommunityPage.css';

/** The server's answer while its tables for this have not been created. */
const NOT_OPEN = 'Requests and contributions are not open yet.';

/** Shared layout of "Request a book" and "Contribute a book": a form, and what the reader sent before. */
export default function CommunityPage({ title, intro, signIn, error, form, listTitle, empty, items, renderItem, aside }) {
  const { isAuthenticated } = useAuth();
  const { pathname, search } = useLocation();
  const returnTo = encodeURIComponent(`${pathname}${search}`);

  return (
    <section className="section">
      <div className="container community">
        <nav className="community__switch" aria-label="Help the library grow">
          <NavLink to="/contribute">Contribute a book</NavLink>
          <NavLink to="/request">Request a book</NavLink>
        </nav>
        <header className="community__head">
          <h1 className="section-title">{title}</h1>
          <p>{intro}</p>
        </header>
        {error === NOT_OPEN ? (
          <p className="community__card" role="status">This page is almost ready. Please come back soon.</p>
        ) : (
          <div className="community__layout">
            {isAuthenticated ? form : (
              <div className="community__card">
                <h2>Sign in first</h2>
                <p>{signIn}</p>
                <div className="community__actions">
                  <Link to={`/login?returnTo=${returnTo}`} className="btn btn--primary">Sign in</Link>
                  <Link to={`/signup?returnTo=${returnTo}`} className="btn btn--secondary">Create a free account</Link>
                </div>
              </div>
            )}
            <div className="community__side">
              {aside}
              {isAuthenticated ? (
                <section>
                  <h2>{listTitle}</h2>
                  {error ? <p role="alert">{error}</p> : null}
                  {items && !items.length ? <p className="community__muted">{empty}</p> : null}
                  <ul className="community__list">{(items ?? []).map(renderItem)}</ul>
                </section>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** What was sent, how it stands, and the library's reply. */
export function SentItem({ title, detail, status, tone, reply, children }) {
  return (
    <li>
      <p className="community__item-head">
        <strong>{title}</strong>
        <span className={`pill pill--${tone}`}>{status}</span>
      </p>
      {detail ? <p className="community__muted">{detail}</p> : null}
      {reply ? <p className="community__reply"><b>Bookoleaf replied:</b> {reply}</p> : null}
      {children ? <div className="community__actions">{children}</div> : null}
    </li>
  );
}
