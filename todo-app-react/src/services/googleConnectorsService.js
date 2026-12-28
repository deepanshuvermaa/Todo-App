import { getLocalDateStr } from '@/utils/dateUtils';

const CONNECTORS_KEY = 'life_google_connectors_v1';
const CACHE_KEY = 'life_google_connector_cache_v1';
const TOKEN_SESSION_KEY = 'life_google_oauth_token';
const PENDING_SYNC_KEY = 'life_pending_google_sync';

export const DEFAULT_CONNECTOR_IDS = ['calendar', 'tasks', 'contacts', 'drive'];

export const GOOGLE_CONNECTORS = [
  {
    id: 'calendar',
    name: 'Google Calendar',
    scope: 'https://www.googleapis.com/auth/calendar.events',
    target: 'Schedule Timeline & Month Grid',
    description: 'Sync upcoming meetings and two-way time blocks with your primary Google Calendar.'
  },
  {
    id: 'tasks',
    name: 'Google Tasks',
    scope: 'https://www.googleapis.com/auth/tasks',
    target: 'Tasks & Focus Queue',
    description: 'Two-way sync for open to-dos and due dates between Google Tasks and LIFE.'
  },
  {
    id: 'contacts',
    name: 'Google Contacts',
    scope: 'https://www.googleapis.com/auth/contacts.readonly',
    target: 'Call Reminders',
    description: 'Pull contact names and phone numbers for instant call reminders.'
  },
  {
    id: 'drive',
    name: 'Google Drive Vault',
    scope: 'https://www.googleapis.com/auth/drive.file',
    target: 'Workspace Backup',
    description: 'Save workspace JSON & Markdown backups to your own Google Drive.'
  },
  {
    id: 'youtube',
    name: 'YouTube Liked / Watchlist',
    scope: 'https://www.googleapis.com/auth/youtube.readonly',
    target: 'Link Manager & Watchlist',
    description: 'Bring liked and bookmarked videos into Link Manager automatically.'
  },
  {
    id: 'gmail',
    name: 'Gmail Action Triage',
    scope: 'https://www.googleapis.com/auth/gmail.readonly',
    target: 'Starred Emails -> Tasks',
    description: 'Convert starred emails into actionable tasks automatically.'
  }
];

export function loadConnectorState() {
  try {
    const raw = localStorage.getItem(CONNECTORS_KEY);
    return raw ? JSON.parse(raw) : { enabled: [], lastSynced: {} };
  } catch {
    return { enabled: [], lastSynced: {} };
  }
}

export function saveConnectorState(state) {
  try {
    localStorage.setItem(CONNECTORS_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

export function loadConnectorCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : { calendarEvents: [] };
  } catch {
    return { calendarEvents: [] };
  }
}

function saveConnectorCache(patch) {
  const prev = loadConnectorCache();
  const next = { ...prev, ...patch };
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch { /* ignore */ }
  return next;
}

export function loadGoogleGisScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) return resolve(window.google.accounts.oauth2);
    const existing = document.getElementById('google-gis-sdk');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google?.accounts?.oauth2));
      existing.addEventListener('error', reject);
      return;
    }
    const script = document.createElement('script');
    script.id = 'google-gis-sdk';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google?.accounts?.oauth2);
    script.onerror = () => reject(new Error('Failed to load Google Identity SDK'));
    document.head.appendChild(script);
  });
}

export function getStoredAccessToken() {
  try {
    const raw = sessionStorage.getItem(TOKEN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() < parsed.expiresAt && parsed.accessToken) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function authorizeGoogleScopes(clientId, scopes = []) {
  if (!clientId) {
    throw new Error('Google Workspace sign-in is not yet enabled on this deployment.');
  }
  const oauth2 = await loadGoogleGisScript();
  if (!oauth2?.initTokenClient) {
    throw new Error('Google OAuth token client unavailable.');
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: scopes.join(' '),
      callback: (resp) => {
        if (resp?.error || !resp?.access_token) {
          reject(new Error(resp?.error_description || resp?.error || 'Google authorization cancelled'));
          return;
        }
        const record = {
          accessToken: resp.access_token,
          scope: resp.scope || scopes.join(' '),
          expiresAt: Date.now() + ((Number(resp.expires_in) || 3500) - 60) * 1000
        };
        try {
          sessionStorage.setItem(TOKEN_SESSION_KEY, JSON.stringify(record));
        } catch { /* ignore */ }
        resolve(record);
      }
    });
    client.requestAccessToken({ prompt: 'consent' });
  });
}

async function fetchJson(url, token, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Google API returned HTTP ${res.status}`);
  }
  return data;
}

export async function syncConnectorById(connectorId, accessToken, store) {
  const connector = GOOGLE_CONNECTORS.find((c) => c.id === connectorId);
  if (!connector) throw new Error('Unknown connector');

  let count = 0;

  if (connectorId === 'calendar') {
    const timeMin = new Date(Date.now() - 86400000).toISOString();
    const timeMax = new Date(Date.now() + 14 * 86400000).toISOString();
    const data = await fetchJson(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime&maxResults=40`,
      accessToken
    );
    const events = (data.items || []).map((ev) => {
      const startIso = ev.start?.dateTime || ev.start?.date || '';
      const datePart = startIso ? startIso.slice(0, 10) : getLocalDateStr();
      const timePart = ev.start?.dateTime ? startIso.slice(11, 16) : '';
      return {
        id: `gcal-${ev.id}`,
        title: ev.summary || 'Calendar Event',
        date: datePart,
        time: timePart,
        htmlLink: ev.htmlLink || '',
        source: 'Google Calendar'
      };
    });
    saveConnectorCache({ calendarEvents: events });
    window.dispatchEvent(new CustomEvent('life:google-calendar-updated', { detail: events }));
    count = events.length;
  } else if (connectorId === 'tasks') {
    const data = await fetchJson(
      'https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?showCompleted=false&maxResults=30',
      accessToken
    );
    const existingTexts = new Set((store.tasks || []).map((t) => (t.text || '').toLowerCase()));
    for (const item of data.items || []) {
      const title = (item.title || '').trim();
      if (!title || existingTexts.has(title.toLowerCase())) continue;
      await store.addTask({
        text: title,
        date: item.due ? item.due.slice(0, 10) : getLocalDateStr(),
        priority: 'medium',
        category: 'Google Tasks'
      });
      count++;
    }
  } else if (connectorId === 'contacts') {
    const data = await fetchJson(
      'https://people.googleapis.com/v1/people/me/connections?personFields=names,phoneNumbers&pageSize=40',
      accessToken
    );
    const contacts = (data.connections || [])
      .map((c) => ({
        name: c.names?.[0]?.displayName || '',
        phone: c.phoneNumbers?.[0]?.value || ''
      }))
      .filter((c) => c.name);
    saveConnectorCache({ contacts });
    count = contacts.length;
  } else if (connectorId === 'youtube') {
    const data = await fetchJson(
      'https://www.googleapis.com/youtube/v3/videos?part=snippet&myRating=like&maxResults=10',
      accessToken
    );
    const existingUrls = new Set((store.links || []).map((l) => l.url));
    for (const v of data.items || []) {
      const url = `https://www.youtube.com/watch?v=${v.id}`;
      if (existingUrls.has(url)) continue;
      await store.addLink({
        url,
        title: v.snippet?.title || 'YouTube Video',
        category: 'YouTube Sync',
        notes: v.snippet?.channelTitle || ''
      });
      count++;
    }
  } else if (connectorId === 'gmail') {
    const list = await fetchJson(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is:starred&maxResults=10',
      accessToken
    );
    const existingTexts = new Set((store.tasks || []).map((t) => (t.text || '').toLowerCase()));
    for (const m of list.messages || []) {
      const msg = await fetchJson(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`,
        accessToken
      );
      const subject = msg.payload?.headers?.find((h) => h.name === 'Subject')?.value || 'Starred Email';
      const title = `[Gmail] ${subject}`;
      if (!existingTexts.has(title.toLowerCase())) {
        await store.addTask({
          text: title,
          date: getLocalDateStr(),
          priority: 'medium',
          category: 'Gmail'
        });
        count++;
      }
    }
  } else if (connectorId === 'drive') {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      tasks: store.tasks || [],
      notes: store.notes || [],
      expenses: store.expenses || [],
      habits: store.habits || []
    };
    const metadata = { name: `life-workspace-backup-${getLocalDateStr()}.json`, mimeType: 'application/json' };
    const boundary = 'life_backup_boundary';
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(snapshot)}\r\n--${boundary}--`;
    await fetchJson('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', accessToken, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body
    });
    count = 1;
  }

  const prevState = loadConnectorState();
  const nextState = {
    enabled: prevState.enabled.includes(connectorId) ? prevState.enabled : [...prevState.enabled, connectorId],
    lastSynced: { ...(prevState.lastSynced || {}), [connectorId]: new Date().toISOString() }
  };
  saveConnectorState(nextState);
  return { count, state: nextState };
}

export async function syncMultipleConnectors(connectorIds = [], accessToken, store) {
  let totalItems = 0;
  const syncedApps = [];
  const failedApps = [];
  let latestState = loadConnectorState();

  for (const id of connectorIds) {
    try {
      const res = await syncConnectorById(id, accessToken, store);
      totalItems += res.count;
      latestState = res.state;
      syncedApps.push(id);
    } catch (err) {
      failedApps.push({ id, error: err?.message || 'Sync error' });
    }
  }

  return { syncedApps, failedApps, totalItems, state: latestState };
}

export function queuePendingGoogleSync(connectorIds, accessToken) {
  try {
    sessionStorage.setItem(PENDING_SYNC_KEY, JSON.stringify({ connectorIds, accessToken }));
  } catch { /* ignore */ }
}

export async function consumeAndRunPendingGoogleSync(store) {
  let raw = null;
  try {
    raw = sessionStorage.getItem(PENDING_SYNC_KEY);
    if (raw) sessionStorage.removeItem(PENDING_SYNC_KEY);
  } catch { /* ignore */ }
  if (!raw) return null;
  try {
    const { connectorIds, accessToken } = JSON.parse(raw);
    if (!Array.isArray(connectorIds) || !connectorIds.length || !accessToken) return null;
    return await syncMultipleConnectors(connectorIds, accessToken, store);
  } catch {
    return null;
  }
}

export async function pushTaskToGoogleCalendar(task) {
  const tokenObj = getStoredAccessToken();
  if (!tokenObj?.accessToken) {
    throw new Error('Connect Google Calendar in Settings first to sync events.');
  }

  const dateStr = task.date || getLocalDateStr();
  const timeStr = (task.time && /^\d{2}:\d{2}$/.test(task.time)) ? task.time : '09:00';
  const durationMins = Number(task.duration) > 0 ? Number(task.duration) : 30;
  const startDt = new Date(`${dateStr}T${timeStr}:00`);
  const endDt = new Date(startDt.getTime() + durationMins * 60 * 1000);

  const eventPayload = {
    summary: task.text || 'LIFE Focus Block',
    description: task.tags?.length ? `Tags: ${task.tags.join(', ')}\nCreated in LIFE` : 'Created in LIFE',
    start: { dateTime: startDt.toISOString() },
    end: { dateTime: endDt.toISOString() }
  };

  const data = await fetchJson(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    tokenObj.accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(eventPayload)
    }
  );

  return { eventId: data.id, htmlLink: data.htmlLink };
}

export async function pushTaskToGoogleTasks(task) {
  const tokenObj = getStoredAccessToken();
  if (!tokenObj?.accessToken) {
    throw new Error('Connect Google Tasks in Settings first.');
  }

  const payload = {
    title: task.text || 'LIFE Task',
    status: task.completed ? 'completed' : 'needsAction',
    ...(task.date ? { due: new Date(`${task.date}T12:00:00Z`).toISOString() } : {})
  };

  const data = await fetchJson(
    'https://www.googleapis.com/tasks/v1/lists/@default/tasks',
    tokenObj.accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }
  );

  return { taskId: data.id };
}
