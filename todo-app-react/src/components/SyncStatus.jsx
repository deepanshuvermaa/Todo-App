import React, { useState } from 'react';
import useAppStore from '@/store/useAppStore';

const SyncStatus = () => {
  const { isAuthenticated, userEmail, syncStatus, lastSyncTime, syncToCloud } = useAppStore();
  const [showMenu, setShowMenu] = useState(false);

  if (!isAuthenticated || !userEmail) return null;

  return (
    <div className="relative w-full">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-[#141418] hover:bg-white dark:hover:bg-[#1A1A20] border border-zinc-200/80 dark:border-white/[0.08] transition text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2 w-2 shrink-0">
            {syncStatus === 'syncing' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EA580C] opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                syncStatus === 'syncing'
                  ? 'bg-[#EA580C]'
                  : syncStatus === 'failed'
                  ? 'bg-rose-500'
                  : syncStatus === 'offline'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
            />
          </span>
          <span className="text-[12px] font-medium text-zinc-700 dark:text-zinc-200 truncate">
            {syncStatus === 'syncing' ? 'Syncing...' : syncStatus === 'offline' ? 'Offline' : 'Synced'}
          </span>
        </div>
        <span className="text-[10.5px] font-mono text-zinc-400 dark:text-zinc-500 truncate max-w-[90px]">
          {lastSyncTime ? new Date(lastSyncTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live'}
        </span>
      </button>

      {showMenu && (
        <div className="absolute bottom-full left-0 mb-2 w-full bg-white dark:bg-[#141418] rounded-xl shadow-xl z-50 border border-zinc-200 dark:border-white/[0.1] p-3.5 space-y-2.5">
          <div>
            <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Signed in as</p>
            <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate mt-0.5">{userEmail}</p>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={() => {
                syncToCloud();
                setShowMenu(false);
              }}
              className="btn-primary flex-1 py-1.5 text-xs"
            >
              Refresh
            </button>
            <button
              onClick={() => setShowMenu(false)}
              className="btn-secondary py-1.5 px-2.5 text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SyncStatus;
