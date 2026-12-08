import React, { useState, useEffect, useRef } from 'react';
import { Eye, EyeOff, ArrowLeft, Check } from 'lucide-react';
import { cloudflareSyncService as syncService } from '../../services/CloudflareSyncService';
import BrandMark from '@/components/BrandMark';
import {
  GOOGLE_CONNECTORS,
  DEFAULT_CONNECTOR_IDS,
  authorizeGoogleScopes,
  queuePendingGoogleSync
} from '@/services/googleConnectorsService';

export default function AuthModal({ onSuccess, onClose, onTryGuest }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

  const [googleClientId, setGoogleClientId] = useState(() => {
    const envId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (envId && !envId.includes('your_google')) return envId;
    return '';
  });
  const [gsiReady, setGsiReady] = useState(false);
  const [selectedApps, setSelectedApps] = useState(DEFAULT_CONNECTOR_IDS);
  const googleBtnRef = useRef(null);

  const toggleApp = (id) => {
    setSelectedApps((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleOneClickGoogleConnect = async () => {
    if (!googleClientId) {
      setError('Google sign-in is not yet configured for this workspace. Use email below.');
      return;
    }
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

  // Check runtime Google OAuth configuration silently
  useEffect(() => {
    let mounted = true;
    fetch('/api/auth/google')
      .then((r) => r.json())
      .then((data) => {
        if (mounted && data?.clientId && !googleClientId) {
          setGoogleClientId(data.clientId);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Load Google Identity Services when a Client ID is available
  useEffect(() => {
    if (!googleClientId) {
      setGsiReady(false);
      return;
    }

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
        setGsiReady(true);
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

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password || !passwordConfirm) {
      setError('Please fill all fields');
      return;
    }

    if (password !== passwordConfirm) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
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
      setError('Please fill all fields');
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
    <div className="fixed inset-0 min-h-screen w-full flex items-center justify-center z-50 bg-[#08080A]/80 backdrop-blur-md p-4">
      {onClose && (
        <button
          onClick={onClose}
          className="absolute top-6 left-6 z-20 text-white/80 hover:text-white inline-flex items-center gap-2 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      )}

      <div className="relative z-10 w-full max-w-md bg-[#FAF9F5] dark:bg-[#121216] rounded-3xl shadow-2xl p-7 sm:p-8 border border-zinc-200 dark:border-white/[0.1]">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <BrandMark size={48} className="mb-3.5 shadow-md" />
          <h1 className="text-3xl font-editorial tracking-tight text-zinc-900 dark:text-white">
            {mode === 'login' ? 'Welcome back to LIFE' : 'Begin your LIFE OS'}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Personal operating system
          </p>
        </div>

        {/* Google Auth + Instant App Connector Picker */}
        <div className="space-y-3 mb-5">
          <div className="rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white/80 dark:bg-[#16161B] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                Auto-connect with your Google account
              </span>
              <span className="text-[10.5px] font-mono text-zinc-400">
                {selectedApps.length} selected
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GOOGLE_CONNECTORS.map((c) => {
                const picked = selectedApps.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleApp(c.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border transition ${
                      picked
                        ? 'bg-[#141413] text-white border-[#141413] dark:bg-white dark:text-[#09090B] dark:border-white'
                        : 'bg-zinc-50 dark:bg-[#121216] text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-white/[0.08]'
                    }`}
                  >
                    {picked && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                    <span>{c.name.replace('Google ', '').replace(' Vault', '').replace(' Liked / Watchlist', '').replace(' Action Triage', '')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleOneClickGoogleConnect}
            className="w-full py-2.5 px-4 rounded-full border border-zinc-200 dark:border-white/[0.12] bg-white dark:bg-[#1A1A1D] hover:bg-zinc-50 dark:hover:bg-[#222226] text-sm font-semibold text-zinc-800 dark:text-white flex items-center justify-center gap-2.5 shadow-xs transition disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>
              {loading
                ? 'Connecting Google...'
                : mode === 'signup'
                ? 'Connect & Sign up with Google'
                : 'Connect & Continue with Google'}
            </span>
          </button>

          {googleClientId && selectedApps.length === 0 && (
            <div ref={googleBtnRef} className="w-full min-h-[40px] flex items-center justify-center" />
          )}
        </div>

        {/* Divider */}
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200/80 dark:border-white/[0.08]" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
            <span className="px-3 bg-[#FCFBF8] dark:bg-[#121215] text-gray-400">
              or continue with email
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 bg-gray-100 dark:bg-[#18181B] p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
              mode === 'login'
                ? 'bg-white dark:bg-[#222226] text-gray-900 dark:text-white shadow-xs'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
              mode === 'signup'
                ? 'bg-white dark:bg-[#222226] text-gray-900 dark:text-white shadow-xs'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={mode === 'login' ? handleSignIn : handleSignUp} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white dark:bg-[#18181B] border border-gray-200 dark:border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:outline-none transition"
              placeholder="name@domain.com"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white dark:bg-[#18181B] border border-gray-200 dark:border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:outline-none transition pr-11"
                placeholder="Password"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showPasswordConfirm ? 'text' : 'password'}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  className="w-full bg-white dark:bg-[#18181B] border border-gray-200 dark:border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-indigo-500 focus:outline-none transition pr-11"
                  placeholder="Confirm password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  aria-label={showPasswordConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
                >
                  {showPasswordConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-medium border border-rose-200 dark:border-rose-500/30">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-medium border border-emerald-200 dark:border-emerald-500/30">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:opacity-90 disabled:opacity-50 font-semibold py-2.5 rounded-xl text-sm transition shadow-sm"
          >
            {loading ? 'Authenticating...' : mode === 'login' ? 'Continue with Email' : 'Create Account'}
          </button>
        </form>

        {onTryGuest && (
          <div className="mt-4 pt-3.5 border-t border-zinc-200/70 dark:border-white/[0.08] text-center">
            <button
              type="button"
              disabled={loading}
              onClick={onTryGuest}
              className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition"
            >
              Continue without an account — try live workspace
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
