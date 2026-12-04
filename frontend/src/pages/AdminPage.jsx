import { useCallback, useEffect, useState } from 'react';
import { requestAdmin } from '../api/admin.js';
import AdminCatalog from '../components/admin/AdminCatalog.jsx';
import Icon from '../components/Icon.jsx';

function AdminSignIn({ onSignIn }) {
  const [pending, setPending] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setError('');
    setPending(true);
    setPasswordVisible(false);
    try {
      await requestAdmin('/login', {
        method: 'POST',
        data: { email: fields.get('email'), password: fields.get('password') },
      });
      form.reset();
      onSignIn();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="panel mt-6 grid max-w-md gap-4 p-5 sm:p-7" method="post" onSubmit={submit}>
      <label className="grid gap-1.5 text-sm font-medium">
        Email
        <input autoComplete="username" className="control" name="email" required type="email" />
      </label>
      <div className="grid gap-1.5 text-sm font-medium">
        <label htmlFor="admin-password">Password</label>
        <div className="relative">
          <input
            autoComplete="current-password"
            className="control pr-14"
            id="admin-password"
            name="password"
            required
            type={passwordVisible ? 'text' : 'password'}
          />
          <button
            aria-controls="admin-password"
            aria-label={passwordVisible ? 'Hide password' : 'Show password'}
            className="button button-quiet absolute inset-y-0 right-0 w-11 p-0"
            disabled={pending}
            onClick={() => setPasswordVisible((visible) => !visible)}
            type="button"
          >
            <Icon name={passwordVisible ? 'eyeOff' : 'eye'} />
          </button>
        </div>
      </div>
      {error && <p className="feedback-error" role="alert">{error}</p>}
      <button className="button button-primary w-full" disabled={pending} type="submit">
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const expireSession = useCallback(() => setSession(false), []);

  useEffect(() => {
    const controller = new AbortController();
    requestAdmin('/session', { signal: controller.signal })
      .then(({ authenticated }) => {
        if (!controller.signal.aborted) {
          setSession(authenticated);
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) {
          setError(failure.message);
        }
      });
    return () => controller.abort();
  }, [version]);

  async function signOut() {
    setError('');
    setSigningOut(true);
    try {
      await requestAdmin('/logout', { method: 'POST' });
      expireSession();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="page-shell max-w-[66rem]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="page-title">
          {session ? 'Manage catalog' : 'Admin sign-in'}
        </h1>
        {session && (
          <button className="button button-secondary" disabled={signingOut} onClick={signOut} type="button">
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        )}
      </div>
      {error && (
        <div className="mt-4">
          <p className="feedback-error" role="alert">{error}</p>
          {session === null && (
            <button className="text-link mt-2 cursor-pointer text-sm" onClick={() => { setError(''); setVersion((value) => value + 1); }} type="button">
              Try again
            </button>
          )}
        </div>
      )}
      {session === null && !error && <p className="mt-4 text-sm text-muted" role="status">Checking sign-in…</p>}
      {session === false && <AdminSignIn onSignIn={() => { setError(''); setSession(true); }} />}
      {session === true && <AdminCatalog onSessionExpired={expireSession} />}
    </main>
  );
}
