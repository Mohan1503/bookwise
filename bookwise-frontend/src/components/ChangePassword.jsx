import { useState } from 'react';
import { Check, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MIN_PASSWORD } from '../utils/auth';

const EMPTY = { current: '', next: '', confirm: '' };

/** The "Password" panel on the profile page. */
export default function ChangePassword() {
  const { user, changePassword } = useAuth();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function show(next) {
    setOpen(next);
    setForm(EMPTY);
    setError('');
    setSaved(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.current) return setError('Enter your current password.');
    if (form.next.length < MIN_PASSWORD) return setError(`Your new password needs at least ${MIN_PASSWORD} characters.`);
    if (form.next !== form.confirm) return setError('The new passwords do not match.');
    setSaving(true);
    const result = await changePassword({ currentPassword: form.current, newPassword: form.next });
    setSaving(false);
    if (!result.success) return setError(result.error);
    show(false);
    return setSaved(true);
  }

  const field = (name, label, autoComplete) => (
    <div className="field">
      <label className="field__label" htmlFor={`password-${name}`}>{label}</label>
      <input
        id={`password-${name}`}
        type="password"
        className="input"
        autoComplete={autoComplete}
        maxLength={128}
        value={form[name]}
        onChange={(event) => {
          const { value } = event.target;
          setForm((current) => ({ ...current, [name]: value }));
          setError('');
        }}
      />
    </div>
  );

  return (
    <div className="panel">
      <h2 className="panel__title">Password</h2>
      {saved ? (
        <p className="profile__saved" role="status">
          <Check size={15} aria-hidden="true" />
          Password changed. Your other devices have been signed out.
        </p>
      ) : null}
      {open ? (
        <form className="profile__form" onSubmit={handleSubmit} noValidate>
          {/* Lets password managers update the right account. */}
          <input type="text" name="username" autoComplete="username" value={user?.email ?? ''} readOnly hidden />
          {field('current', 'Current password', 'current-password')}
          {field('next', `New password (at least ${MIN_PASSWORD} characters)`, 'new-password')}
          {field('confirm', 'Repeat new password', 'new-password')}
          {error ? <p className="field__error" role="alert">{error}</p> : null}
          <div className="profile__form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Changing…' : 'Change password'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => show(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <p className="panel__hint">Changing it signs you out on your other devices.</p>
          <button type="button" className="btn btn--secondary" onClick={() => show(true)}>
            <KeyRound size={15} aria-hidden="true" />
            Change password
          </button>
        </>
      )}
    </div>
  );
}
