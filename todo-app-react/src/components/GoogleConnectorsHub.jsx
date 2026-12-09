import React, { useState, useEffect } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Heading, Text } from '@astryxdesign/core/Text';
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
    <Card elevation="low" padding={5}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Link2 size={15} className="text-[#225BFF]" />
              <Heading level={4} weight="semibold">Connected Google Apps</Heading>
              {connectorState.enabled.length > 0 && (
                <Badge label={`${connectorState.enabled.length} Linked`} variant="green" />
              )}
            </div>
            <Text type="supporting" color="secondary">
              Select everything you want linked and authorize once — Calendar, Tasks, Contacts &amp; Drive auto-sync immediately.
            </Text>
          </div>

          <Button
            label={
              syncingId === 'batch'
                ? 'Connecting...'
                : `Connect & Sync Selected (${selectedIds.length})`
            }
            icon={<RefreshCw size={16} />}
            variant="primary"
            size="sm"
            isLoading={syncingId === 'batch'}
            isDisabled={syncingId === 'batch' || selectedIds.length === 0}
            onClick={() => handleConnectSelected(selectedIds)}
          />
        </div>

        {statusMsg && <Banner status="success" container="card" title={statusMsg} />}
        {errorMsg && <Banner status="error" container="card" title={errorMsg} />}

        <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-3`}>
          {list.map((c) => {
            const Icon = ICON_MAP[c.id] || Link2;
            const isLinked = connectorState.enabled.includes(c.id);
            const isChecked = selectedIds.includes(c.id);
            const lastSync = connectorState.lastSynced?.[c.id];
            const isBusy = syncingId === c.id;

            return (
              <Card key={c.id} elevation={isChecked ? 'low' : 'none'} padding={4}>
                <div
                  onClick={() => togglePick(c.id)}
                  className="flex flex-col justify-between gap-3 cursor-pointer h-full"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#E6F0FF] dark:bg-blue-500/15 text-[#225BFF] flex items-center justify-center shrink-0">
                          <Icon size={15} />
                        </div>
                        <div>
                          <div className="text-[13px] font-semibold leading-tight">{c.name}</div>
                          <Text type="supporting" color="secondary">{c.target}</Text>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        {isLinked && <Badge label="Linked" variant="green" />}
                        <CheckboxInput
                          label={c.name}
                          isLabelHidden
                          value={isChecked}
                          size="sm"
                          onChange={() => togglePick(c.id)}
                        />
                      </div>
                    </div>

                    <Text type="supporting" color="secondary">{c.description}</Text>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                    <span className="text-[10.5px] font-mono opacity-60 truncate max-w-[140px]">
                      {lastSync
                        ? `Synced ${new Date(lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                        : isChecked
                        ? 'Selected for sync'
                        : 'Not selected'}
                    </span>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Button
                        label={isBusy ? 'Syncing...' : isLinked ? 'Sync' : 'Connect'}
                        variant={isLinked ? 'secondary' : 'primary'}
                        size="sm"
                        isLoading={isBusy}
                        isDisabled={isBusy}
                        onClick={() => handleSingleConnect(c)}
                      />
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </Card>
  );
};

export default GoogleConnectorsHub;
