import React, { useState } from 'react';
import { Switch } from '@astryxdesign/core/Switch';
import useAppStore from '@/store/useAppStore';
import StorageAdapter from '@/core/storage/StorageAdapter';
import { pushLiveNotification, requestNotificationAccess } from '@/services/notificationService';
import GoogleConnectorsHub from '@/components/GoogleConnectorsHub';
import ConfirmDialog from '@/components/ConfirmDialog';
import Screen, { ScreenAction } from '@/components/Screen';

const storage = new StorageAdapter();

const Settings = () => {
  const {
    darkMode,
    toggleDarkMode,
    isAuthenticated,
    isGuest,
    userEmail,
    signOut
  } = useAppStore();

  const [confirmState, setConfirmState] = useState(null);

  const confirmClearAllData = async () => {
    await storage.clear();
    window.location.reload();
  };

  return (
    <Screen title="Settings" meta="Workspace preferences, connected apps, and notifications">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      <section className="life-section">
        <h2>Account</h2>
        <div className="life-plain-row">
          <div>
            <strong>{isAuthenticated && userEmail ? userEmail : 'Local workspace'}</strong>
            <p className="life-quiet">
              {isGuest
                ? 'Saved locally on this device'
                : isAuthenticated
                ? 'Signed in with edge cloud sync'
                : 'Using offline local storage'}
            </p>
          </div>
          {isGuest ? (
            <ScreenAction
              label="Save and sign in"
              primary
              onClick={() => window.dispatchEvent(new Event('life:open-auth'))}
            />
          ) : (
            isAuthenticated &&
            signOut && (
              <ScreenAction
                label="Sign out"
                onClick={async () => {
                  await signOut();
                  window.location.reload();
                }}
              />
            )
          )}
        </div>
      </section>

      <section className="life-section">
        <h2>Experience</h2>
        <div className="life-plain-row">
          <div>
            <strong>Dark theme</strong>
            <p className="life-quiet">Switch between light and dark surfaces</p>
          </div>
          <Switch
            label="Dark theme"
            isLabelHidden
            value={!!darkMode}
            onChange={() => toggleDarkMode()}
          />
        </div>
        <div className="life-plain-row">
          <div>
            <strong>Notifications</strong>
            <p className="life-quiet">Enable reminder alerts and preview live notification cards</p>
          </div>
          <ScreenAction
            label="Test alert"
            onClick={async () => {
              const perm = await requestNotificationAccess();
              await pushLiveNotification({
                category: 'Focus Session',
                headline: 'Arriving at Daily Target · 85%',
                subtitle: perm === 'granted' ? 'Alerts active on this device' : 'Live notification preview',
                badgeText: perm === 'granted' ? 'Active' : 'Preview',
                badgeTone: 'emerald',
                progress: 85,
                url: '/alarms',
                actionLabel: 'Open Focus'
              });
            }}
          />
        </div>
        <div className="life-plain-row">
          <div>
            <strong>Workspace walkthrough</strong>
            <p className="life-quiet">Replay the short workspace setup</p>
          </div>
          <ScreenAction
            label="Replay setup"
            onClick={() => {
              try { localStorage.removeItem('life_onboarding_v2'); } catch { /* storage unavailable */ }
              window.dispatchEvent(new Event('life:open-onboarding'));
            }}
          />
        </div>
      </section>

      <section className="life-section">
        <h2>Google apps</h2>
        <GoogleConnectorsHub />
      </section>

      <section className="life-section">
        <h2>Clear local data</h2>
        <div className="life-plain-row">
          <div>
            <strong>Reset workspace</strong>
            <p className="life-quiet">Permanently remove locally stored entries from this browser</p>
          </div>
          <button
            type="button"
            className="life-text-btn"
            onClick={() =>
              setConfirmState({
                message: 'Reset workspace data?',
                detail: 'This permanently clears your local tasks, notes, habits, expenses, and reminders on this device.',
                confirmLabel: 'Reset Everything',
                danger: true,
                onConfirm: confirmClearAllData
              })
            }
          >
            Reset workspace
          </button>
        </div>
      </section>
    </Screen>
  );
};

export default Settings;
