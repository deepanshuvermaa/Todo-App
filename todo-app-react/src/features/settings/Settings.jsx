import React, { useState } from 'react';
import useAppStore from '@/store/useAppStore';
import StorageAdapter from '@/core/storage/StorageAdapter';
import { pushLiveNotification, requestNotificationAccess } from '@/services/notificationService';
import GoogleConnectorsHub from '@/components/GoogleConnectorsHub';
import { Bell, Compass, LogOut, Trash2, Moon, Sun } from 'lucide-react';

const storage = new StorageAdapter();

const Settings = () => {
  const {
    darkMode,
    toggleDarkMode,
    isAuthenticated,
    userEmail,
    signOut
  } = useAppStore();

  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const confirmClearAllData = async () => {
    setShowClearConfirm(false);
    await storage.clear();
    window.location.reload();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="life-panel p-6 max-w-sm w-full space-y-4">
            <div>
              <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                Reset workspace data?
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                This permanently clears your local tasks, notes, habits, expenses, and reminders on this device.
              </p>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={confirmClearAllData}
                className="btn-danger"
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Workspace preferences, connected apps, and notifications
        </p>
      </div>

      {/* Account */}
      <section className="life-panel divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
        <div className="px-5 py-3.5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Account
          </h2>
        </div>
        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-zinc-900 dark:text-white">
              {isAuthenticated && userEmail ? userEmail : 'Local Workspace'}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {isAuthenticated ? 'Signed in to your personal workspace' : 'Using offline local storage'}
            </div>
          </div>
          {isAuthenticated && signOut && (
            <button
              onClick={async () => {
                await signOut();
                window.location.reload();
              }}
              className="btn-secondary inline-flex items-center gap-1.5 shrink-0"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </section>

      {/* Appearance & Alerts */}
      <section className="life-panel divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
        <div className="px-5 py-3.5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Experience
          </h2>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {darkMode ? (
              <Moon size={16} className="text-zinc-400 shrink-0" />
            ) : (
              <Sun size={16} className="text-[#EA580C] shrink-0" />
            )}
            <div>
              <div className="text-sm font-medium text-zinc-900 dark:text-white">Appearance</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Switch between Studio Paper and Carbon Dark mode
              </div>
            </div>
          </div>

          <button
            onClick={toggleDarkMode}
            className="btn-secondary shrink-0 text-xs"
          >
            {darkMode ? 'Dark' : 'Light'}
          </button>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Bell size={16} className="text-zinc-400 shrink-0" />
            <div>
              <div className="text-sm font-medium text-zinc-900 dark:text-white">Notifications</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Enable reminder alerts and preview live notification cards
              </div>
            </div>
          </div>

          <button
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
            className="btn-secondary shrink-0 text-xs"
          >
            Test Alert
          </button>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Compass size={16} className="text-zinc-400 shrink-0" />
            <div>
              <div className="text-sm font-medium text-zinc-900 dark:text-white">Workspace Walkthrough</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Replay the setup cadence and guided tour
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              try { localStorage.removeItem('life_onboarding_v2'); } catch {}
              window.dispatchEvent(new Event('life:open-onboarding'));
            }}
            className="btn-primary shrink-0 text-xs"
          >
            Launch Tour
          </button>
        </div>
      </section>

      {/* Google Ecosystem */}
      <GoogleConnectorsHub />

      {/* Danger Zone */}
      <section className="life-panel divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
        <div className="px-5 py-3.5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-rose-600 dark:text-rose-400">
            Workspace Reset
          </h2>
        </div>
        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-zinc-900 dark:text-white">Clear Local Data</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Remove all locally saved entries from this browser
            </div>
          </div>
          <button
            onClick={() => setShowClearConfirm(true)}
            className="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-semibold inline-flex items-center gap-1.5 transition shrink-0"
          >
            <Trash2 size={13} />
            <span>Reset Workspace</span>
          </button>
        </div>
      </section>
    </div>
  );
};

export default Settings;
