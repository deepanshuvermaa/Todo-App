import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cloudflareSyncService as syncService } from '../../services/CloudflareSyncService';
import BrandMark from '@/components/BrandMark';
import '@/styles/life-world.css';
import {
  GOOGLE_CONNECTORS,
  DEFAULT_CONNECTOR_IDS,
  authorizeGoogleScopes,
  queuePendingGoogleSync
} from '@/services/googleConnectorsService';
import '@/pages/landing.css';

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.72-2.45 1.16-4.23 1.16-3.25 0-6-2.19-6.99-5.14H1.01v3.14C3.03 21.17 7.19 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.01 14.01a7.17 7.17 0 0 1 0-4.02V6.85H1.01a11.98 11.98 0 0 0 0 10.3l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.85c1.79 0 3.4.62 4.66 1.82l3.49-3.49C18.07 1.19 15.29 0 12 0 7.19 0 3.03 2.83 1.01 6.85l4 3.14c.99-2.95 3.74-5.14 6.99-5.14Z"
      />
    </svg>
  );
}

export default function AuthModal({ onSuccess, onClose, onTryGuest, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode === 'signup' ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showGoogleOptions, setShowGoogleOptions] = useState(false);

  const [googleClientId, setGoogleClientId] = useState(() => {
    const envId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (envId && !envId.includes('your_google')) return envId;
    return '';
  });
  const [selectedApps, setSelectedApps] = useState(DEFAULT_CONNECTOR_IDS);
  const googleBtnRef = useRef(null);
  const dialogRef = useRef(null);
  const emailRef = useRef(null);
  const googleClientIdRef = useRef(googleClientId);
  googleClientIdRef.current = googleClientId;

  useEffect(() => {
    setMode(initialMode === 'signup' ? 'signup' : 'login');
  }, [initialMode]);

  const toggleApp = (id) => {
    setSelectedApps((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleOneClickGoogleConnect = async () => {
    if (!googleClientId) return;
    setError('');
    setLoading(true);
    try {
      const scopes = Array.from(
        new Set([
          'openid',
          'email',
          'profile',
          ...GOOGLE_CONNECTORS.filter((c) => selectedApps.includes(c.id)).map((c) => c.scope)
        ])
      );
      const tokenObj = await authorizeGoogleScopes(googleClientId, scopes);
      const { user, error: gErr } = await syncService.signInWithGoogleCredential({
        accessToken: tokenObj.accessToken,
        clientId: googleClientId
      });
      if (gErr || !user) {
        setLoading(false);
        setError(gErr || 'Google authentication failed');
        return;
      }
      if (selectedApps.length > 0) {
        queuePendingGoogleSync(selectedApps, tokenObj.accessToken);
      }
      setLoading(false);
      onSuccess(user);
    } catch (err) {
      setLoading(false);
      setError(err?.message || 'Google connection cancelled');
    }
  };

  useEffect(() => {
    let mounted = true;
    fetch('/api/auth/google')
      .then((r) => r.json())
      .then((data) => {
        if (mounted && data?.clientId && !googleClientIdRef.current) {
          setGoogleClientId(data.clientId);
        }
      })
      .catch(() => {
        // Keep the build-time client id when the auth endpoint is unreachable.
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!googleClientId) return;

    const initGsi = () => {
      if (!window.google?.accounts?.id) return;
      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (response) => {
            if (!response?.credential) return;
            setError('');
            setLoading(true);
            const { user, error: gErr } = await syncService.signInWithGoogleCredential({
              credential: response.credential,
              clientId: googleClientId
            });
            setLoading(false);
            if (gErr || !user) {
              setError(gErr || 'Google authentication failed');
              return;
            }
            onSuccess(user);
          }
        });
        if (googleBtnRef.current) {
          googleBtnRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(googleBtnRef.current, {
            theme: 'outline',
            size: 'large',
            width: Math.min(360, googleBtnRef.current.offsetWidth || 340),
            text: mode === 'signup' ? 'signup_with' : 'continue_with',
            shape: 'pill',
            logo_alignment: 'left'
          });
        }
      } catch (e) {
        console.warn('GSI init warning:', e);
      }
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }

    const existingScript = document.querySelector('script[data-google-gsi="1"]');
    if (existingScript) {
      existingScript.addEventListener('load', initGsi);
      return () => existingScript.removeEventListener('load', initGsi);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = '1';
    script.onload = initGsi;
    document.head.appendChild(script);
  }, [googleClientId, mode, onSuccess]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    emailRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && onClose) {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll('button, input, [href], [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.hasAttribute('disabled'));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password || !passwordConfirm) {
      setError('Fill in every field to create the account.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('Passwords do not match. Enter the same password twice.');
      return;
    }
    if (password.length < 6) {
      setError('Use a password with at least 6 characters.');
      return;
    }

    setLoading(true);
    const { user, error: signUpError } = await syncService.signUpWithEmail(email, password);
    setLoading(false);

    if (signUpError) {
      setError(signUpError);
      return;
    }
    if (user) {
      onSuccess(user);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password) {
      setError('Enter the email and password for this account.');
      return;
    }

    setLoading(true);
    const { user, error: signInError } = await syncService.signInWithEmail(email, password);
    setLoading(false);

    if (signInError) {
      setError(signInError);
      return;
    }
    if (user) {
      onSuccess(user);
    }
  };

  return (
    <div className="life-public">
      <div
        className="auth-overlay"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        <div
          ref={dialogRef}
          className="auth-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-title"
        >
          <div className="auth-dialog-top">
            <div className="lp-brand">
              <BrandMark size={22} />
              <span className="lp-wordmark">LIFE</span>
            </div>
            {onClose && (
              <button type="button" className="auth-close" aria-label="Close sign-in dialog" onClick={onClose}>
                <X size={16} />
              </button>
            )}
          </div>

          <h2 id="auth-title">{mode === 'login' ? 'Sign in to LIFE' : 'Create a LIFE account'}</h2>
          <p>
            {mode === 'login'
              ? 'Sign in to open the same workspace on desktop and phone.'
              : 'Create an account so this workspace can sync after today.'}
          </p>

          <div className="auth-modes" role="group" aria-label="Account action">
            <button
              type="button"
              aria-pressed={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              aria-pressed={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError('');
              }}
            >
              Create account
            </button>
          </div>

          {googleClientId && (
            <div className="auth-stack">
              {selectedApps.length > 0 ? (
                <button
                  type="button"
                  className="lp-pill lp-pill-secondary"
                  disabled={loading}
                  onClick={handleOneClickGoogleConnect}
                >
                  <GoogleMark />
                  <span style={{ marginLeft: 8 }}>
                    {loading
                      ? 'Connecting Google…'
                      : mode === 'signup'
                        ? 'Create account with Google'
                        : 'Sign in with Google'}
                  </span>
                </button>
              ) : (
                <div ref={googleBtnRef} className="auth-google" />
              )}

              <button
                type="button"
                className="lp-text-btn"
                onClick={() => setShowGoogleOptions((prev) => !prev)}
              >
                Google apps to sync ({selectedApps.length} selected)
              </button>

              {showGoogleOptions && (
                <div className="auth-connectors">
                  {GOOGLE_CONNECTORS.map((c) => {
                    const picked = selectedApps.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className="auth-connector"
                        aria-pressed={picked}
                        onClick={() => toggleApp(c.id)}
                      >
                        {c.name
                          .replace('Google ', '')
                          .replace(' Vault', '')
                          .replace(' Liked / Watchlist', '')
                          .replace(' Action Triage', '')}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="auth-divider">or use email</div>
            </div>
          )}

          <form className="auth-stack" onSubmit={mode === 'login' ? handleSignIn : handleSignUp}>
            <div className="auth-field">
              <label htmlFor="life-auth-email">Email</label>
              <input
                ref={emailRef}
                id="life-auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="life-auth-password">Password</label>
              <input
                id="life-auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={loading}
                required
              />
            </div>

            {mode === 'signup' && (
              <div className="auth-field">
                <label htmlFor="life-auth-password-confirm">Confirm password</label>
                <input
                  id="life-auth-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={passwordConfirm}
                  onChange={(event) => setPasswordConfirm(event.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            )}

            {error && <p className="auth-error" role="alert">{error}</p>}
            {success && <p className="auth-success">{success}</p>}

            <button type="submit" className="lp-pill lp-pill-primary" disabled={loading}>
              {loading ? (mode === 'login' ? 'Signing in…' : 'Creating account…') : mode === 'login' ? 'Sign in with email' : 'Create account'}
            </button>
          </form>

          {onTryGuest && (
            <div className="auth-guest">
              <p>No account yet? Try the workspace on this device. It will not sync until you sign in.</p>
              <button
                type="button"
                className="lp-pill lp-pill-secondary"
                style={{ width: '100%', marginTop: 12 }}
                disabled={loading}
                onClick={onTryGuest}
              >
                Try without an account
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
