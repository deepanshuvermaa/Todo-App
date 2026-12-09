import React, { useState } from 'react';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Switch } from '@astryxdesign/core/Switch';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import useAppStore from '@/store/useAppStore';
import StorageAdapter from '@/core/storage/StorageAdapter';
import { pushLiveNotification, requestNotificationAccess } from '@/services/notificationService';
import GoogleConnectorsHub from '@/components/GoogleConnectorsHub';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Bell, Compass, LogOut, Trash2, Moon, Sun } from 'lucide-react';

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
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      <div className="space-y-1">
        <Heading level={1} weight="bold">Settings</Heading>
        <Text type="supporting" color="secondary">
          Workspace preferences, connected apps, and notifications
        </Text>
      </div>

      {/* Account */}
      <Card elevation="low" padding={5}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Heading level={5} color="secondary">Account</Heading>
            {isGuest && <Badge label="Guest Mode" variant="warning" />}
          </div>

          <div className="flex items-center justify-between gap-4 pt-1 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar name={userEmail || 'Workspace'} size="md" />
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">
                  {isAuthenticated && userEmail ? userEmail : 'Local Workspace'}
                </div>
                <Text type="supporting" color="secondary">
                  {isGuest
                    ? 'Saved locally on this device'
                    : isAuthenticated
                    ? 'Signed in with edge cloud sync'
                    : 'Using offline local storage'}
                </Text>
              </div>
            </div>

            {isGuest ? (
              <Button
                label="Save & Sign In"
                variant="primary"
                size="sm"
                onClick={() => window.dispatchEvent(new Event('life:open-auth'))}
              />
            ) : (
              isAuthenticated &&
              signOut && (
                <Button
                  label="Sign Out"
                  icon={<LogOut size={16} />}
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await signOut();
                    window.location.reload();
                  }}
                />
              )
            )}
          </div>
        </div>
      </Card>

      {/* Experience */}
      <Card elevation="low" padding={5}>
        <div className="space-y-4">
          <Heading level={5} color="secondary">Experience</Heading>

          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            <div className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {darkMode ? (
                  <Moon size={16} className="text-[#225BFF] shrink-0" />
                ) : (
                  <Sun size={16} className="text-[#225BFF] shrink-0" />
                )}
                <div>
                  <div className="text-sm font-medium">Carbon Dark Theme</div>
                  <Text type="supporting" color="secondary">
                    Switch between Astryx Neutral Light and Carbon Dark surfaces
                  </Text>
                </div>
              </div>
              <Switch
                label="Carbon Dark Theme"
                isLabelHidden
                value={!!darkMode}
                onChange={() => toggleDarkMode()}
              />
            </div>

            <div className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Bell size={16} className="opacity-60 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Notifications</div>
                  <Text type="supporting" color="secondary">
                    Enable reminder alerts and preview live notification cards
                  </Text>
                </div>
              </div>
              <Button
                label="Test Alert"
                variant="secondary"
                size="sm"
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

            <div className="py-3.5 pb-1 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Compass size={16} className="opacity-60 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Workspace Walkthrough</div>
                  <Text type="supporting" color="secondary">
                    Replay the setup cadence and guided tour
                  </Text>
                </div>
              </div>
              <Button
                label="Launch Tour"
                variant="primary"
                size="sm"
                onClick={() => {
                  try { localStorage.removeItem('life_onboarding_v2'); } catch {}
                  window.dispatchEvent(new Event('life:open-onboarding'));
                }}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Google Ecosystem */}
      <GoogleConnectorsHub />

      {/* Workspace Reset */}
      <Card elevation="low" padding={5}>
        <div className="flex items-center justify-between gap-4">
          <div>
            <Heading level={5} color="secondary">Clear Local Data</Heading>
            <Text type="supporting" color="secondary">
              Permanently remove locally stored entries from this browser
            </Text>
          </div>
          <Button
            label="Reset Workspace"
            icon={<Trash2 size={16} />}
            variant="destructive"
            size="sm"
            onClick={() =>
              setConfirmState({
                message: 'Reset workspace data?',
                detail: 'This permanently clears your local tasks, notes, habits, expenses, and reminders on this device.',
                confirmLabel: 'Reset Everything',
                danger: true,
                onConfirm: confirmClearAllData
              })
            }
          />
        </div>
      </Card>
    </div>
  );
};

export default Settings;
