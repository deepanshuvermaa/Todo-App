import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from '@/astryx-themes';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Banner } from '@astryxdesign/core/Banner';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading, Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/Stack';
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
      <div className="fixed inset-0 min-h-screen w-full flex items-center justify-center z-50 bg-[#0A1317]/65 backdrop-blur-md p-4 overflow-y-auto">
        {onClose && (
          <div className="fixed top-5 left-5 z-20">
            <Button
              label="Back"
              icon={<ArrowLeft size={16} />}
              variant="secondary"
              size="sm"
              onClick={onClose}
            />
          </div>
        )}

        <div className="relative z-10 w-full max-w-md my-auto">
          <Card elevation="high" padding={6}>
            <VStack gap={5}>
              <div className="flex flex-col items-center text-center">
                <BrandMark size={42} className="mb-3" />
                <Heading level={3} weight="bold">
                  {mode === 'login' ? 'Welcome back to Astryx' : 'Create your Astryx account'}
                </Heading>
                <div className="mt-1">
                  <Text type="supporting" color="secondary">
                    {mode === 'login'
                      ? 'Your unified tasks, schedule, notes & habits workspace.'
                      : 'Sign up and sync across Google Calendar, Tasks & Drive.'}
                  </Text>
                </div>
              </div>

              {/* Google Apps Auto-Connect Picker */}
              <div className="space-y-2.5">
                <div className="rounded-xl bg-[#EEF2F7] p-3 border border-black/[0.06]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#445564]">
                      Connect Google Apps Together
                    </span>
                    <span className="text-[11px] font-mono text-[#225BFF] font-semibold">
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
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition border ${
                            picked
                              ? 'bg-[#225BFF] text-white border-[#225BFF]'
                              : 'bg-white text-[#445564] border-black/10 hover:border-black/25'
                          }`}
                        >
                          {picked && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                          <span>{c.name.replace('Google ', '').replace(' Vault', '').replace(' Liked / Watchlist', '').replace(' Action Triage', '')}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button
                  label={
                    loading
                      ? 'Connecting Google...'
                      : mode === 'signup'
                      ? 'Connect & Sign up with Google'
                      : 'Connect & Continue with Google'
                  }
                  variant="secondary"
                  width="full"
                  isDisabled={loading}
                  onClick={handleOneClickGoogleConnect}
                />

                {googleClientId && selectedApps.length === 0 && (
                  <div ref={googleBtnRef} className="w-full min-h-[40px] flex items-center justify-center" />
                )}
              </div>

              <Divider label="or with email" />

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
                  placeholder="Password"
                  isDisabled={loading}
                  isRequired
                />

                {mode === 'signup' && (
                  <TextInput
                    label="Confirm Password"
                    type="password"
                    value={passwordConfirm}
                    onChange={(val) => setPasswordConfirm(val)}
                    placeholder="Confirm password"
                    isDisabled={loading}
                    isRequired
                  />
                )}

                {error && <Banner status="error" title={error} container="card" />}
                {success && <Banner status="success" title={success} container="card" />}

                <Button
                  type="submit"
                  label={loading ? 'Authenticating...' : mode === 'login' ? 'Continue with Email' : 'Create Account'}
                  variant="primary"
                  width="full"
                  isLoading={loading}
                />
              </form>

              {onTryGuest && (
                <div className="pt-1 border-t border-black/[0.08] text-center">
                  <Button
                    label="Continue without an account — try live workspace"
                    variant="ghost"
                    size="sm"
                    width="full"
                    isDisabled={loading}
                    onClick={onTryGuest}
                  />
                </div>
              )}
            </VStack>
          </Card>
        </div>
      </div>
    </Theme>
  );
}
