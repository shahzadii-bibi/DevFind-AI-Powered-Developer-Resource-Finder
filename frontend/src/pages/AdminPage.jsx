import { useCallback, useEffect, useState } from 'react';
import { requestAdmin } from '../api/admin.js';
import AdminCatalog from '../components/admin/AdminCatalog.jsx';

const primary = 'cursor-pointer rounded-sm bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand/90 disabled:opacity-45';
const control = 'rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink';

function AdminSignIn({ onSignIn }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setError('');
    setPending(true);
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
    <form className="mt-6 grid max-w-sm gap-4" method="post" onSubmit={submit}>
      <label className="grid gap-1.5 text-sm font-medium">
        Email
        <input autoComplete="username" className={control} name="email" required type="email" />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Password
        <input autoComplete="current-password" className={control} name="password" required type="password" />
      </label>
      {error && <p className="text-sm text-muted" role="alert">{error}</p>}
      <button className={primary + ' w-fit'} disabled={pending} type="submit">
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
    <main className="mx-auto max-w-5xl px-5 pb-16 pt-10 sm:px-9 sm:pt-14">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <h1 className="text-4xl font-semibold leading-tight tracking-tight">
          {session ? 'Manage catalog' : 'Admin sign-in'}
        </h1>
        {session && (
          <button className="cursor-pointer text-sm font-medium text-brand underline disabled:opacity-45" disabled={signingOut} onClick={signOut} type="button">
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        )}
      </div>
      {error && (
        <div className="mt-4">
          <p className="text-sm text-muted" role="alert">{error}</p>
          {session === null && (
            <button className="mt-2 cursor-pointer text-sm text-brand underline" onClick={() => { setError(''); setVersion((value) => value + 1); }} type="button">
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
