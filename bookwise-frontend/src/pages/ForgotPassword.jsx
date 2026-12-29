import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, Mail, MailCheck } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { requestPasswordReset } from '../services/api';
import { isValidEmail } from '../utils/auth';
import './Auth.css';

/** Asks for an email address and sends a link to choose a new password. */
export default function ForgotPassword() {
  useDocumentTitle('Forgot password');
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email ?? '');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(null); // { email, minutes }

  async function handleSubmit(event) {
    event.preventDefault();
    const address = email.trim();
    if (!isValidEmail(address)) return setError('Enter a valid email address.');
    setError('');
    setSending(true);
    try {
      const { minutes } = await requestPasswordReset(address);
      setSent({ email: address, minutes });
    } catch (reason) {
      setError(reason.message);
    } finally {
      setSending(false);
    }
    return undefined;
  }

  if (sent) {
    return (
      <div className="auth-card">
        <header className="auth-card__header" role="status">
          <h1 className="auth-card__title">Check your email</h1>
          <p className="auth-card__subtitle">
            If <strong className="auth-card__address">{sent.email}</strong> has a Bookoleaf account, we have sent it a
            link to choose a new password.
          </p>
        </header>
        <div className="auth-alert auth-alert--info">
          <MailCheck size={17} aria-hidden="true" />
          <span>The link works once, for {sent.minutes} minutes. If you can&rsquo;t see the email, look in your spam folder.</span>
        </div>
        <p className="auth-card__switch">
          <button type="button" className="auth-link" onClick={() => setSent(null)}>Try another address</button>
          {' or '}
          <Link to="/login">go back to sign in</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <header className="auth-card__header">
        <h1 className="auth-card__title">Forgot your password?</h1>
        <p className="auth-card__subtitle">Enter the email address you signed up with. We&rsquo;ll send you a link to choose a new password.</p>
      </header>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="forgot-email">Email address</label>
          <div className="auth-input">
            <Mail size={17} aria-hidden="true" />
            <input
              id="forgot-email"
              type="email"
              className={error ? 'input input--error' : 'input'}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError('');
              }}
              placeholder="you@example.com"
              autoComplete="email"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'forgot-error' : undefined}
            />
          </div>
          {error ? (
            <p className="field__error" id="forgot-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {error}
            </p>
          ) : null}
        </div>
        <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={sending}>
          {sending ? 'Sending…' : 'Send the link'}
        </button>
      </form>
      <p className="auth-card__switch">Remembered it? <Link to="/login">Sign in</Link></p>
    </div>
  );
}
