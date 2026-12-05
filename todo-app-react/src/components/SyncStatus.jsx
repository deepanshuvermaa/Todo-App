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
        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-gray-100/80 dark:bg-[#181C27] hover:bg-gray-200/70 dark:hover:bg-[#1F2433] border border-gray-200/70 dark:border-white/10 transition text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            {syncStatus === 'syncing' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                syncStatus === 'syncing'
                  ? 'bg-indigo-500'
                  : syncStatus === 'failed'
                  ? 'bg-rose-500'
                  : syncStatus === 'offline'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
            />
          </span>
          <span className="text-[13px] font-medium text-gray-700 dark:text-gray-200 truncate">
            {syncStatus === 'syncing' ? 'Syncing...' : syncStatus === 'offline' ? 'Offline Mode' : 'Edge Synced'}
          </span>
        </div>
        <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">D1</span>
      </button>

      {showMenu && (
        <div className="absolute bottom-full left-0 mb-2 w-full bg-white dark:bg-[#181C27] rounded-xl shadow-xl z-50 border border-gray-200 dark:border-white/10 p-3.5">
          <div className="mb-2.5 pb-2.5 border-b border-gray-100 dark:border-white/10">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Account</p>
            <p className="text-xs font-mono font-medium text-gray-900 dark:text-gray-100 truncate mt-0.5">{userEmail}</p>
          </div>

          <div className="mb-3 space-y-1">
            <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
              <span>Status</span>
              <span className="font-semibold capitalize text-gray-900 dark:text-gray-100">{syncStatus}</span>
            </div>
            {lastSyncTime && (
              <div className="text-[11px] text-gray-400">
                Last synced: {new Date(lastSyncTime).toLocaleTimeString()}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => {
                syncToCloud();
                setShowMenu(false);
              }}
              className="flex-1 py-1.5 px-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition"
            >
              Sync Now
            </button>
            <button
              onClick={() => setShowMenu(false)}
              className="py-1.5 px-2.5 text-xs font-medium text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition"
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
