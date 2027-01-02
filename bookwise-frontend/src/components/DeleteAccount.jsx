import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/** The last panel on the profile page. Needs the password, because it cannot be undone. */
export default function DeleteAccount() {
  const { user, deleteAccount, forgetDeletedAccount } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Sign out only after leaving this page: it needs a signed-in reader, so ending the
  // session here would send them to the sign-in page instead of Home.
  const deleted = useRef(false);
  useEffect(() => () => {
    if (deleted.current) forgetDeletedAccount();
  }, [forgetDeletedAccount]);

  if (user?.roles?.includes('superadmin')) return null; // the library must keep its admin

  function show(next) {
    setOpen(next);
    setPassword('');
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!password) {
      setError('Enter your password to confirm.');
      return;
    }
    setDeleting(true);
    const result = await deleteAccount(password);
    if (result.success) {
      deleted.current = true;
      navigate('/', { replace: true });
      return;
    }
    setDeleting(false);
    setError(result.error);
  }

  return (
    <div className="panel">
      <h2 className="panel__title">Delete account</h2>
      <p className="panel__hint">
        This permanently removes your account, saved pages, bookmarks, highlights, wishlist, streak, goals and requests, and the PDFs in My books on this device. Books you contributed stay in the library without your name. It cannot be undone.
      </p>
      {open ? (
        <form className="profile__form" onSubmit={handleSubmit} noValidate>
          <input type="text" name="username" autoComplete="username" value={user?.email ?? ''} readOnly hidden />
          <div className="field">
            <label className="field__label" htmlFor="delete-password">Your password</label>
            <input
              id="delete-password"
              type="password"
              className="input"
              autoComplete="current-password"
              maxLength={128}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
            />
          </div>
          {error ? <p className="field__error" role="alert">{error}</p> : null}
          <div className="profile__form-actions">
            <button type="submit" className="btn profile__delete" disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete my account forever'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => show(false)} disabled={deleting}>Keep my account</button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn btn--secondary" onClick={() => show(true)}>
          <Trash2 size={15} aria-hidden="true" />
          Delete account
        </button>
      )}
    </div>
  );
}
