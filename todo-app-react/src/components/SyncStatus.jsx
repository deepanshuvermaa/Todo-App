import React, { useState } from 'react';
import useAppStore from '@/store/useAppStore';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';

const SyncStatus = () => {
  const { isAuthenticated, userEmail, syncStatus, lastSyncTime, syncToCloud } = useAppStore();
  const [showMenu, setShowMenu] = useState(false);

  if (!isAuthenticated || !userEmail) return null;

  const dotVariant =
    syncStatus === 'syncing'
      ? 'accent'
      : syncStatus === 'failed'
      ? 'error'
      : syncStatus === 'offline'
      ? 'warning'
      : 'success';

  const statusLabel =
    syncStatus === 'syncing'
      ? 'Syncing...'
      : syncStatus === 'failed'
      ? 'Sync Error'
      : syncStatus === 'offline'
      ? 'Offline'
      : 'Synced';

  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => setShowMenu((prev) => !prev)}
        className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl border border-black/[0.08] dark:border-white/[0.08] transition text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
        style={{ backgroundColor: 'var(--color-background-surface)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <StatusDot
            label={statusLabel}
            variant={dotVariant}
            isPulsing={syncStatus === 'syncing'}
          />
          <Text type="supporting" weight="medium">
            {statusLabel}
          </Text>
        </div>
        <span className="text-[11px] font-mono opacity-60 truncate max-w-[85px]">
          {lastSyncTime
            ? new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Live'}
        </span>
      </button>

      {showMenu && (
        <div
          className="absolute bottom-full left-0 mb-2 w-full rounded-xl shadow-xl z-50 border border-black/10 dark:border-white/[0.12] p-3.5 space-y-2.5"
          style={{ backgroundColor: 'var(--color-background-surface)' }}
        >
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
              Signed in as
            </p>
            <p className="text-xs font-medium truncate mt-0.5">{userEmail}</p>
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              label="Sync Now"
              variant="primary"
              size="sm"
              width="full"
              onClick={() => {
                syncToCloud();
                setShowMenu(false);
              }}
            />
            <Button
              label="Close"
              variant="secondary"
              size="sm"
              onClick={() => setShowMenu(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default SyncStatus;
