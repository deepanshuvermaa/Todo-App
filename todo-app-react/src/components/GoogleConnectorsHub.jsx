import React, { useState, useEffect } from 'react';
import useAppStore from '@/store/useAppStore';
import {
  GOOGLE_CONNECTORS,
  DEFAULT_CONNECTOR_IDS,
  loadConnectorState,
  authorizeGoogleScopes,
  getStoredAccessToken,
  syncConnectorById,
  syncMultipleConnectors
} from '@/services/googleConnectorsService';
import { pushLiveNotification } from '@/services/notificationService';
import {
  Calendar,
  CheckSquare,
  Users,
  HardDrive,
  PlaySquare,
  Mail,
  RefreshCw,
  CheckCircle2,
  Link2,
  Check
} from 'lucide-react';

const ICON_MAP = {
  calendar: Calendar,
  tasks: CheckSquare,
  contacts: Users,
  drive: HardDrive,
  youtube: PlaySquare,
  gmail: Mail
};

const GoogleConnectorsHub = ({ compact = false }) => {
  const store = useAppStore();
  const [connectorState, setConnectorState] = useState(loadConnectorState);
  const [selectedIds, setSelectedIds] = useState(() => {
    const existing = loadConnectorState().enabled;
    return existing.length > 0 ? existing : DEFAULT_CONNECTOR_IDS;
  });
  const [clientId, setClientId] = useState(() => {
    const envId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    return envId && !envId.includes('your_google') ? envId : '';
  });
  const [syncingId, setSyncingId] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!clientId) {
      fetch('/api/auth/google')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.clientId) setClientId(d.clientId);
        })
        .catch(() => {});
    }
  }, [clientId]);

  const togglePick = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConnectSelected = async (overrideIds) => {
    const targets = overrideIds || selectedIds;
    if (!targets.length) return;
    setErrorMsg('');
    setStatusMsg('');
    if (!clientId.trim()) {
      setErrorMsg('Google Workspace sign-in is not yet enabled on this deployment.');
      return;
    }

    setSyncingId('batch');
    try {
      const neededScopes = Array.from(
        new Set([
          'openid',
          'email',
          'profile',
          ...GOOGLE_CONNECTORS.filter((c) => targets.includes(c.id)).map((c) => c.scope)
        ])
      );
      let tokenObj = getStoredAccessToken();
      const missingScope = GOOGLE_CONNECTORS
        .filter((c) => targets.includes(c.id))
        .some((c) => !tokenObj?.scope?.includes(c.scope));

      if (!tokenObj || missingScope) {
        tokenObj = await authorizeGoogleScopes(clientId, neededScopes);
      }

      const res = await syncMultipleConnectors(targets, tokenObj.accessToken, store);
      setConnectorState(res.state);
      const msg = `Connected ${res.syncedApps.length} Google app${res.syncedApps.length === 1 ? '' : 's'} (${res.totalItems} item${res.totalItems === 1 ? '' : 's'} synced)`;
      setStatusMsg(msg);
      await pushLiveNotification({
        category: 'Google Ecosystem',
        headline: msg,
        subtitle: 'Calendar, Tasks, Contacts & Drive updated seamlessly',
        badgeText: 'Synced',
        badgeTone: 'emerald',
        progress: 100
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Could not complete Google authorization');
    } finally {
      setSyncingId(null);
    }
  };

  const handleSingleConnect = async (connector) => {
    if (!selectedIds.includes(connector.id)) {
      setSelectedIds((prev) => [...prev, connector.id]);
    }
    setErrorMsg('');
    setStatusMsg('');
    if (!clientId.trim()) {
      setErrorMsg('Google Workspace sign-in is not yet enabled on this deployment.');
      return;
    }

    setSyncingId(connector.id);
    try {
      let tokenObj = getStoredAccessToken();
      if (!tokenObj || !tokenObj.scope?.includes(connector.scope)) {
        const union = Array.from(
          new Set([
            ...GOOGLE_CONNECTORS.filter((c) => selectedIds.includes(c.id)).map((c) => c.scope),
            connector.scope
          ])
        );
        tokenObj = await authorizeGoogleScopes(clientId, union);
      }
      const { count, state } = await syncConnectorById(connector.id, tokenObj.accessToken, store);
      setConnectorState(state);
      const msg = `${connector.name} synced (${count} item${count === 1 ? '' : 's'})`;
      setStatusMsg(msg);
      await pushLiveNotification({
        category: 'Connected Apps',
        headline: msg,
        subtitle: `Updated inside ${connector.target}`,
        badgeText: 'Synced',
        badgeTone: 'emerald',
        progress: 100
      });
    } catch (err) {
      setErrorMsg(err?.message || `Failed to connect ${connector.name}`);
    } finally {
      setSyncingId(null);
    }
  };

  const list = compact ? GOOGLE_CONNECTORS.slice(0, 4) : GOOGLE_CONNECTORS;

  return (
    <div className="life-panel p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Link2 size={15} className="text-[#EA580C]" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Connected Google Apps
            </h3>
            {connectorState.enabled.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                {connectorState.enabled.length} Linked
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Select everything you want linked and authorize with Google once — Calendar, Tasks, Contacts & Drive auto-sync immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleConnectSelected(selectedIds)}
          disabled={syncingId === 'batch' || selectedIds.length === 0}
          className="btn-primary inline-flex items-center gap-1.5 text-xs disabled:opacity-50"
        >
          <RefreshCw size={12} className={syncingId === 'batch' ? 'animate-spin' : ''} />
          <span>
            {syncingId === 'batch'
              ? 'Connecting...'
              : `Connect & Sync Selected (${selectedIds.length})`}
          </span>
        </button>
      </div>

      {statusMsg && (
        <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 size={14} />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-3`}>
        {list.map((c) => {
          const Icon = ICON_MAP[c.id] || Link2;
          const isLinked = connectorState.enabled.includes(c.id);
          const isChecked = selectedIds.includes(c.id);
          const lastSync = connectorState.lastSynced?.[c.id];
          const isBusy = syncingId === c.id;

          return (
            <div
              key={c.id}
              onClick={() => togglePick(c.id)}
              className={`flex flex-col justify-between p-3.5 rounded-xl border gap-3 cursor-pointer transition ${
                isChecked
                  ? 'bg-[#FAF9F5] dark:bg-[#18181D] border-zinc-300 dark:border-white/[0.16]'
                  : 'bg-white/50 dark:bg-[#121216] border-zinc-200/70 dark:border-white/[0.06] opacity-75'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#121216] border border-zinc-200/80 dark:border-white/[0.1] flex items-center justify-center text-zinc-700 dark:text-zinc-200">
                      <Icon size={15} />
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-zinc-900 dark:text-white leading-tight">
                        {c.name}
                      </div>
                      <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                        {c.target}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isLinked && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                        Linked
                      </span>
                    )}
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center transition ${
                        isChecked
                          ? 'bg-[#141413] dark:bg-white border-[#141413] dark:border-white text-white dark:text-[#09090B]'
                          : 'border-zinc-300 dark:border-zinc-600'
                      }`}
                    >
                      {isChecked && <Check size={11} strokeWidth={3} />}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {c.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-200/60 dark:border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 truncate max-w-[140px]">
                  {lastSync ? `Synced ${new Date(lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Included in batch'}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSingleConnect(c);
                  }}
                  disabled={isBusy}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                    isLinked
                      ? 'bg-white dark:bg-[#121216] border border-zinc-200 dark:border-white/[0.14] text-zinc-800 dark:text-zinc-100 hover:border-zinc-400'
                      : 'bg-[#141413] hover:bg-black text-white dark:bg-[#FAFAFA] dark:hover:bg-white dark:text-[#09090B]'
                  }`}
                >
                  {isBusy ? 'Syncing...' : isLinked ? 'Sync' : 'Connect'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GoogleConnectorsHub;
