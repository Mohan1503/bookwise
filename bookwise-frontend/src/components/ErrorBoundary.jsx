import { Component } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

const RELOADED_AT = 'bookwise.reloadedAt';
// After a new version goes live, a tab opened earlier can ask for page code that is gone.
const MISSING_CODE = /dynamically imported module|importing a module script|javascript mime type|unable to preload css/i;

/** Reload to pick up the new version, but never twice in a row. */
function reloadOnce() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT) ?? 0) < 30000) return false;
    sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  } catch {
    return false; // without storage we could not tell a second reload from the first
  }
  window.location.reload();
  return true;
}

class Boundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    if (MISSING_CODE.test(error?.message ?? '')) reloadOnce();
  }

  componentDidUpdate(previous) {
    // Going to another page clears the error.
    if (this.state.error && previous.path !== this.props.path) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container section">
        <div className="empty-state" role="alert">
          <span className="empty-state__icon" aria-hidden="true"><AlertCircle size={28} /></span>
          <h1 className="empty-state__title">Something went wrong</h1>
          <p className="empty-state__text">This page could not be shown. Reloading usually fixes it.</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>Reload the page</button>
        </div>
      </div>
    );
  }
}

/** Shows a message instead of a blank screen when a page crashes or can't load. */
export default function ErrorBoundary({ children }) {
  const { pathname } = useLocation();
  return <Boundary path={pathname}>{children}</Boundary>;
}
