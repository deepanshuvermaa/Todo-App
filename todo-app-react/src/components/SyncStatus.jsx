import React, { useState } from 'react';
import useAppStore from '@/store/useAppStore';
import { Cloud, RefreshCw, Check, AlertCircle, WifiOff } from 'lucide-react';

const SyncStatus = () => {
  const { isAuthenticated, userEmail, syncStatus, lastSyncTime, syncToCloud, signOut } = useAppStore();
  const [showMenu, setShowMenu] = useState(false);

  if (!isAuthenticated || !userEmail) return null;

  return (
    <div className="relative w-full">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50/80 dark:bg-gray-800/40 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200/50 dark:border-gray-700/50 transition text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2 w-2 shrink-0">
            {syncStatus === 'syncing' ? (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
            ) : syncStatus === 'success' || syncStatus === 'idle' ? (
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-40"></span>
            ) : null}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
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
          <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300 truncate">
            {syncStatus === 'syncing' ? 'Syncing...' : 'Edge Synced'}
          </span>
        </div>

        <span className="text-[10px] text-gray-400 font-mono">D1</span>
      </button>

      {showMenu && (
        <div className="absolute bottom-full left-0 mb-2 w-full bg-white dark:bg-[#151821] rounded-xl shadow-xl z-50 border border-gray-200 dark:border-gray-700/80 p-3">
          <div className="mb-2 pb-2 border-b border-gray-100 dark:border-gray-800">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Account</p>
            <p className="text-xs font-mono font-medium text-gray-800 dark:text-gray-200 truncate">{userEmail}</p>
          </div>

          <div className="mb-3">
            <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
              <span>Status</span>
              <span className="font-medium capitalize text-gray-900 dark:text-gray-200">{syncStatus}</span>
            </div>
            {lastSyncTime && (
              <div className="text-[10px] text-gray-400">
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
              className="flex-1 py-1.5 px-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg transition"
            >
              Sync Now
            </button>
            <button
              onClick={() => setShowMenu(false)}
              className="py-1.5 px-2 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition"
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
