import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, LockKeyhole } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAdminAuth } from './AdminAuth.jsx';
import { adminApiRequest } from './adminApi.js';
import './admin.css';

export default function AdminLogin() {
  const auth = useAdminAuth();
  const navigate = useNavigate();
  const [csrfToken, setCsrfToken] = useState('');
  const [form, setForm] = useState({ username: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const csrfRequest = useRef(null);

  function retryCsrf({ preserveError = false } = {}) {
    if (!preserveError) setError('');
    csrfRequest.current = adminApiRequest('/api/admin/auth/csrf').then((result) => result.csrfToken);
    csrfRequest.current.then(setCsrfToken).catch(() => setError('A secure login session could not be started. Please try again.'));
  }

  useEffect(() => {
    if (auth.status !== 'unauthenticated') return undefined;
    let active = true;
    if (!csrfRequest.current) {
      csrfRequest.current = adminApiRequest('/api/admin/auth/csrf').then((result) => result.csrfToken);
    }
    csrfRequest.current.then((token) => {
      if (active) setCsrfToken(token);
    }).catch(() => {
      if (active) setError('A secure login session could not be started. Please try again.');
    });
    return () => { active = false; };
  }, [auth.status]);

  if (auth.status === 'authenticated') return <Navigate to="/admin" replace />;

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (error) setError('');
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || !csrfToken) return;
    setBusy(true);
    setError('');
    try {
      await auth.login({ ...form, csrfToken });
      setForm({ username: '', password: '' });
      navigate('/admin', { replace: true });
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in. Please try again.');
      setForm((current) => ({ ...current, password: '' }));
      if (loginError.status === 403) {
        setError('The secure sign-in check was rejected. The token was refreshed; please try again.');
        retryCsrf({ preserveError: true });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-login-page" id="admin-main">
      <a className="skip-link" href="#admin-login-form">Skip to admin login</a>
      <div className="admin-login-wrap">
        <Link className="admin-back-link" to="/">
          <ArrowLeft size={16} aria-hidden="true" /> Back to the public website
        </Link>
        <section className="admin-login-card" aria-labelledby="admin-login-title">
          <div className="admin-login-mark" aria-hidden="true"><LockKeyhole size={22} /></div>
          <span className="admin-eyebrow">SMART IDEAL TECHNOLOGIES</span>
          <h1 id="admin-login-title">Admin sign in</h1>
          <p className="admin-login-intro">Sign in to manage approved company information.</p>

          {auth.status === 'error' && (
            <div className="admin-notice admin-notice-error" role="alert">
              <p>{auth.message}</p>
              <button type="button" className="admin-inline-button" onClick={auth.refreshSession}>Try again</button>
            </div>
          )}
          {error && (
            <div className="admin-notice admin-notice-error" role="alert">
              <p>{error}</p>
              {!csrfToken && <button type="button" className="admin-inline-button" onClick={retryCsrf}>Retry secure sign in</button>}
            </div>
          )}

          <form id="admin-login-form" onSubmit={submit} aria-busy={busy}>
            <label className="admin-field" htmlFor="admin-username">
              <span>Username</span>
              <input
                id="admin-username"
                name="username"
                autoComplete="username"
                value={form.username}
                onChange={update}
                required
                maxLength={80}
                disabled={busy}
              />
            </label>
            <label className="admin-field" htmlFor="admin-password">
              <span>Password</span>
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={update}
                required
                maxLength={256}
                disabled={busy}
              />
            </label>
            <button className="admin-button admin-button-primary admin-login-submit" type="submit" disabled={busy || !csrfToken}>
              {busy ? 'Signing in…' : 'Sign in'}
              {!busy && <ArrowUpRight size={17} aria-hidden="true" />}
            </button>
            {auth.status === 'checking' && <p className="admin-inline-status" role="status">Checking existing session…</p>}
            {!csrfToken && auth.status === 'unauthenticated' && !error && <p className="admin-inline-status" role="status">Preparing secure sign in…</p>}
          </form>
          <p className="admin-login-footnote">Administrator accounts are provisioned locally.</p>
        </section>
      </div>
    </main>
  );
}
