import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { resetPassword } from '../services/api';
import { MIN_PASSWORD } from '../utils/auth';
import './Auth.css';

/** Opened from the emailed link, which carries the token after the #. */
export default function ResetPassword() {
  useDocumentTitle('Choose a new password');
  const { hash } = useLocation();
  const { logout } = useAuth();
  const token = new URLSearchParams(hash.slice(1)).get('token') ?? '';
  const [form, setForm] = useState({ next: '', confirm: '' });
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (form.next.length < MIN_PASSWORD) return setError(`Your new password needs at least ${MIN_PASSWORD} characters.`);
    if (form.next !== form.confirm) return setError('The passwords do not match.');
    setError('');
    setSaving(true);
    try {
      await resetPassword({ token, newPassword: form.next });
      logout(); // earlier sign-ins have ended, including one in this browser
      setDone(true);
    } catch (reason) {
      if (reason.status === 400) setExpired(true);
      else setError(reason.message);
    } finally {
      setSaving(false);
    }
    return undefined;
  }

  if (done) {
    return (
      <div className="auth-card">
        <header className="auth-card__header" role="status">
          <h1 className="auth-card__title">Password changed</h1>
          <p className="auth-card__subtitle">You can now sign in with your new password. For safety, you were signed out on all your devices.</p>
        </header>
        <Link to="/login" replace className="btn btn--primary btn--block btn--lg">Sign in</Link>
      </div>
    );
  }

  if (!token || expired) {
    return (
      <div className="auth-card">
        <header className="auth-card__header" role="alert">
          <h1 className="auth-card__title">This link doesn&rsquo;t work</h1>
          <p className="auth-card__subtitle">It may have expired or already been used, or part of it is missing. Ask for a new one and open the latest email.</p>
        </header>
        <Link to="/forgot-password" className="btn btn--primary btn--block btn--lg">Send a new link</Link>
      </div>
    );
  }

  const field = (name, label) => (
    <div className="field">
      <label className="field__label" htmlFor={`reset-${name}`}>{label}</label>
      <div className="auth-input">
        <Lock size={17} aria-hidden="true" />
        <input
          id={`reset-${name}`}
          type={visible ? 'text' : 'password'}
          className="input"
          autoComplete="new-password"
          maxLength={128}
          value={form[name]}
          onChange={(event) => {
            const { value } = event.target;
            setForm((current) => ({ ...current, [name]: value }));
            setError('');
          }}
        />
        {name === 'next' ? (
          <button
            type="button"
            className="auth-input__toggle"
            onClick={() => setVisible((shown) => !shown)}
            aria-label={visible ? 'Hide passwords' : 'Show passwords'}
            aria-pressed={visible}
          >
            {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
          </button>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="auth-card">
      <header className="auth-card__header">
        <h1 className="auth-card__title">Choose a new password</h1>
        <p className="auth-card__subtitle">Use at least {MIN_PASSWORD} characters, and not a password you use elsewhere.</p>
      </header>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {field('next', 'New password')}
        {field('confirm', 'Repeat new password')}
        {error ? (
          <p className="field__error" role="alert">
            <AlertCircle size={14} aria-hidden="true" />
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={saving}>
          {saving ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </div>
  );
}
