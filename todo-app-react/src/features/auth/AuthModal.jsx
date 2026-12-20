import React, { useState, useEffect, useRef } from 'react';
import { X, Check, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from '@/astryx-themes';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { TextInput } from '@astryxdesign/core/TextInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Banner } from '@astryxdesign/core/Banner';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading, Text } from '@astryxdesign/core/Text';
import { cloudflareSyncService as syncService } from '../../services/CloudflareSyncService';
import BrandMark from '@/components/BrandMark';
import {
  GOOGLE_CONNECTORS,
  DEFAULT_CONNECTOR_IDS,
  authorizeGoogleScopes,
  queuePendingGoogleSync
} from '@/services/googleConnectorsService';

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

export default function AuthModal({ onSuccess, onClose, onTryGuest }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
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
        if (mounted && data?.clientId && !googleClientId) {
          setGoogleClientId(data.clientId);
        }
      })
      .catch(() => {});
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
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C12]/65 backdrop-blur-md p-4 overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        <div className="relative z-10 w-full max-w-[440px] my-auto">
          <Card elevation="high" padding={6}>
            <div className="space-y-5">
              {/* Integrated header with corner dismiss button */}
              <div className="relative flex flex-col items-center text-center pt-1">
                {onClose && (
                  <div className="absolute -top-1 -right-1">
                    <IconButton
                      label="Close dialog"
                      icon={<X size={16} />}
                      variant="ghost"
                      size="sm"
                      onClick={onClose}
                    />
                  </div>
                )}
                <div className="w-11 h-11 rounded-2xl bg-[#EEF3FF] flex items-center justify-center mb-3 border border-[#225BFF]/15">
                  <BrandMark size={26} />
                </div>
                <Heading level={3} weight="bold">
                  {mode === 'login' ? 'Sign in to LIFE' : 'Create your LIFE account'}
                </Heading>
                <div className="mt-1 max-w-[300px]">
                  <Text type="supporting" color="secondary">
                    {mode === 'login'
                      ? 'Sync your tasks, LIFEDraw boards, notes & habits across devices.'
                      : 'Start a synced workspace across web, desktop & mobile.'}
                  </Text>
                </div>
              </div>

              {/* Google Sign-In (shown when workspace OAuth client ID is configured) */}
              {googleClientId && (
                <>
                  <div className="space-y-2.5">
                    {selectedApps.length > 0 ? (
                      <Button
                        label={
                          loading
                            ? 'Connecting Google...'
                            : mode === 'signup'
                            ? 'Sign up with Google'
                            : 'Continue with Google'
                        }
                        icon={<GoogleMark />}
                        variant="secondary"
                        width="100%"
                        isDisabled={loading}
                        onClick={handleOneClickGoogleConnect}
                      />
                    ) : (
                      <div ref={googleBtnRef} className="w-full min-h-[40px] flex items-center justify-center" />
                    )}

                    <div className="flex items-center justify-between px-1">
                      <button
                        type="button"
                        onClick={() => setShowGoogleOptions((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#445564] hover:text-[#0A1317] transition"
                      >
                        <Sparkles size={12} className="text-[#225BFF]" />
                        <span>Google sync apps ({selectedApps.length} selected)</span>
                        {showGoogleOptions ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>
                    </div>

                    {showGoogleOptions && (
                      <div className="rounded-xl bg-[#F4F6FA] p-2.5 border border-black/[0.06] flex flex-wrap gap-1.5">
                        {GOOGLE_CONNECTORS.map((c) => {
                          const picked = selectedApps.includes(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => toggleApp(c.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition border ${
                                picked
                                  ? 'bg-[#225BFF] text-white border-[#225BFF]'
                                  : 'bg-white text-[#445564] border-black/10 hover:border-black/25'
                              }`}
                            >
                              {picked && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                              <span>
                                {c.name
                                  .replace('Google ', '')
                                  .replace(' Vault', '')
                                  .replace(' Liked / Watchlist', '')
                                  .replace(' Action Triage', '')}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <Divider label="or with email" />
                </>
              )}

              <SegmentedControl
                label="Authentication mode"
                value={mode}
                layout="fill"
                size="sm"
                onChange={(val) => {
                  setMode(val);
                  setError('');
                }}
              >
                <SegmentedControlItem value="login" label="Sign In" />
                <SegmentedControlItem value="signup" label="Sign Up" />
              </SegmentedControl>

              <form onSubmit={mode === 'login' ? handleSignIn : handleSignUp} className="space-y-3.5">
                <TextInput
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(val) => setEmail(val)}
                  placeholder="name@domain.com"
                  isDisabled={loading}
                  isRequired
                />

                <TextInput
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(val) => setPassword(val)}
                  placeholder="Enter your password"
                  isDisabled={loading}
                  isRequired
                />

                {mode === 'signup' && (
                  <TextInput
                    label="Confirm Password"
                    type="password"
                    value={passwordConfirm}
                    onChange={(val) => setPasswordConfirm(val)}
                    placeholder="Re-enter your password"
                    isDisabled={loading}
                    isRequired
                  />
                )}

                {error && <Banner status="error" title={error} container="card" />}
                {success && <Banner status="success" title={success} container="card" />}

                <div className="pt-1">
                  <Button
                    type="submit"
                    label={loading ? 'Signing in...' : mode === 'login' ? 'Continue with Email' : 'Create Account'}
                    variant="primary"
                    size="lg"
                    width="100%"
                    isLoading={loading}
                  />
                </div>
              </form>

              {onTryGuest && (
                <div className="pt-3 border-t border-black/[0.08]">
                  <Button
                    label="Try Live Workspace without an account"
                    variant="secondary"
                    size="sm"
                    width="100%"
                    isDisabled={loading}
                    onClick={onTryGuest}
                  />
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </Theme>
  );
}
