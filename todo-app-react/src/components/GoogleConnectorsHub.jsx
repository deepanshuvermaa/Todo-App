import React, { useState, useEffect } from 'react';
import useAppStore from '@/store/useAppStore';
import { ScreenAction } from '@/components/Screen';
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

const CONNECTOR_LABELS = {
  calendar: 'Calendar',
  tasks: 'Tasks',
  contacts: 'Contacts',
  drive: 'Drive',
  youtube: 'YouTube',
  gmail: 'Gmail'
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
    <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="life-quiet">
              Select the apps to link. Calendar, Tasks, Contacts, and Drive sync after you authorize.
            </p>
          </div>

          <ScreenAction
            label={
              syncingId === 'batch'
                ? 'Connecting…'
                : `Connect selected (${selectedIds.length})`
            }
            disabled={syncingId === 'batch' || selectedIds.length === 0}
            onClick={() => handleConnectSelected(selectedIds)}
          />
        </div>

        {statusMsg && <p className="life-quiet">{statusMsg}</p>}
        {errorMsg && <p className="life-quiet">{errorMsg}</p>}

        <div>
          {list.map((c) => {
            const isLinked = connectorState.enabled.includes(c.id);
            const isChecked = selectedIds.includes(c.id);
            const lastSync = connectorState.lastSynced?.[c.id];
            const isBusy = syncingId === c.id;

            return (
              <div key={c.id} className="life-plain-row" style={{ alignItems: 'flex-start', padding: '10px 0' }}>
                <button
                  type="button"
                  className="life-pick"
                  onClick={() => togglePick(c.id)}
                >
                  <span className={`life-check${isChecked ? ' is-on' : ''}`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <strong>{CONNECTOR_LABELS[c.id] || c.name}</strong>
                    <p className="life-quiet">
                      {[isLinked ? 'Linked' : 'Not linked', lastSync ? `Synced ${new Date(lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </span>
                </button>
                <ScreenAction
                  label={isBusy ? 'Syncing…' : isLinked ? 'Sync' : 'Connect'}
                  disabled={isBusy}
                  onClick={() => handleSingleConnect(c)}
                />
              </div>
            );
          })}
        </div>
    </div>
  );
};

export default GoogleConnectorsHub;
