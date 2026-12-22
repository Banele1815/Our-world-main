import { useEffect, useState } from 'react';
import { ArrowRight, Heart, LockKeyhole } from 'lucide-react';
import { supabase } from '../supabase.js';
import { authRedirectError } from '../lib/utils.js';

export function AuthGate({ onReady }) {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [reset, setReset] = useState(false);
  useEffect(() => {
    const message = authRedirectError();
    if (message) setError(message);
  }, []);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = reset
      ? await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setError(error.message);
    else if (reset) {
      setError('Password reset link sent. Check your inbox.');
      setReset(false);
    } else onReady();
  }
  return (
    <main className="auth-scene">
      <div className="auth-card">
        <div className="auth-logo">
          <Heart fill="currentColor" />
        </div>
        <p className="eyebrow">JUST THE TWO OF YOU</p>
        <h1>
          Our Little <i>World</i>
        </h1>
        <p className="auth-sub">A quieter corner of the internet, made for your story.</p>
        <div className="auth-photo">
          <div className="sunset">
            <span>♡</span>
            <small>YOUR OWN LITTLE WORLD</small>
          </div>
        </div>
        <form onSubmit={submit}>
          <label>
            Email address
            <input
              autoComplete="username"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          {!reset && (
            <label>
              Password
              <input
                autoComplete="current-password"
                type="password"
                minLength="8"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
              />
            </label>
          )}
          {error && <div className="form-alert">{error}</div>}
          <button className="primary-btn full" disabled={busy}>
            {busy ? 'One moment…' : reset ? 'Send reset link' : 'Come in, just us'}{' '}
            <ArrowRight size={16} />
          </button>
        </form>
        <button
          className="auth-link"
          onClick={() => {
            setReset(!reset);
            setError('');
          }}
        >
          {reset ? 'Back to sign in' : 'Forgot your password?'}
        </button>
        <p className="secure-note">
          <LockKeyhole size={12} /> Private invitations only · your space belongs to two
        </p>
      </div>
    </main>
  );
}

export function PasswordRecovery({ invited, onComplete }) {
  const [p, setP] = useState(''),
    [confirm, setConfirm] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (p !== confirm) {
      setError('Those passwords do not match.');
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: p });
    setBusy(false);
    if (error) setError(error.message);
    else onComplete();
  }
  return (
    <main className="auth-scene">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-logo">
          <LockKeyhole />
        </div>
        <p className="eyebrow">{invited ? 'WELCOME' : 'A FRESH START'}</p>
        <h1>{invited ? 'Set your password.' : 'Choose a new password.'}</h1>
        <label>
          New password
          <input
            type="password"
            minLength="10"
            autoComplete="new-password"
            required
            value={p}
            onChange={(e) => setP(e.target.value)}
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            minLength="10"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </label>
        {error && <p className="form-alert">{error}</p>}
        <button className="primary-btn full" disabled={busy}>
          {busy ? 'Saving…' : 'Save password'} <ArrowRight size={15} />
        </button>
      </form>
    </main>
  );
}

export function SetupScreen() {
  return (
    <div className="splash-shell">
      <div className="setup-card">
        <div className="brand-mark">
          <Heart fill="currentColor" />
        </div>
        <p className="eyebrow">BEHIND THE LITTLE WORLD</p>
        <h1>Your private space is not connected yet.</h1>
        <p>
          For safety, the app won’t fall back to public demo data. Add your Supabase project URL and
          publishable key as <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, then run the SQL migration. Setup steps are in
          README.
        </p>
      </div>
    </div>
  );
}
