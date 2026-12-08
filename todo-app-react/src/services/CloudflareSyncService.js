/**
 * Cloudflare D1 Sync Service with Real Session Authentication
 * Handles Login, Sign-up, Logout, and Cloudflare D1 sync
 */

const SESSION_KEY = 'life_auth_session';

class CloudflareSyncService {
  constructor() {
    this.currentUser = this.loadLocalSession();
    this.syncInterval = null;
    this.isSyncing = false;
  }

  loadLocalSession() {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Fallback
    }
    return null;
  }

  getLocalSession() {
    return this.loadLocalSession();
  }

  saveLocalSession(user) {
    this.currentUser = user;
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  // Auth methods
  async restoreSession() {
    const session = this.loadLocalSession();
    if (session && !session.isGuest && !session.token) {
      this.saveLocalSession(null);
      return { user: null, error: null };
    }
    this.currentUser = session;
    if (session) {
      return { user: session, error: null };
    }
    return { user: null, error: null };
  }

  async signInWithEmail(email, password) {
    if (!email || !password) {
      return { user: null, error: 'Email and password required' };
    }

    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', email, password })
      });
      const json = await res.json();
      if (!res.ok || json.error || !json.user || !json.token) {
        return { user: null, error: json.error || 'Invalid email or password' };
      }
      const sessionUser = { ...json.user, token: json.token, isGuest: false };
      this.saveLocalSession(sessionUser);
      return { user: sessionUser, error: null };
    } catch {
      return { user: null, error: 'Unable to reach sign-in server. Please try again.' };
    }
  }

  async signUpWithEmail(email, password) {
    if (!email || !password) {
      return { user: null, error: 'Email and password required' };
    }

    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'signup', email, password })
      });
      const json = await res.json();
      if (!res.ok || json.error || !json.user || !json.token) {
        return { user: null, error: json.error || 'Could not create account' };
      }
      const sessionUser = { ...json.user, token: json.token, isGuest: false };
      this.saveLocalSession(sessionUser);
      return { user: sessionUser, error: null };
    } catch {
      return { user: null, error: 'Unable to reach sign-up server. Please try again.' };
    }
  }

  signInAsGuest() {
    const existing = this.getLocalSession();
    if (existing?.isGuest && existing?.id) {
      return { user: existing, error: null };
    }
    const guestId = `guest_${Date.now().toString(36)}`;
    const guestUser = {
      id: guestId,
      email: 'guest@local.workspace',
      name: 'Guest Workspace',
      role: 'guest',
      isGuest: true,
      provider: 'guest'
    };
    this.saveLocalSession(guestUser);
    return { user: guestUser, error: null };
  }

  async signInWithGoogleCredential({ credential, accessToken, clientId }) {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential, accessToken, clientId })
      });
      const json = await res.json();
      if (!res.ok || !json.user || !json.token) {
        return { user: null, error: json.error || 'Google sign-in failed' };
      }
      const sessionUser = { ...json.user, token: json.token, isGuest: false };
      this.saveLocalSession(sessionUser);
      return { user: sessionUser, error: null };
    } catch (err) {
      return { user: null, error: err.message || 'Network error during Google sign-in' };
    }
  }

  async signInWithMagicLink(email) {
    return this.signInWithEmail(email, 'default');
  }

  async signOut() {
    this.stopAutoSync();
    this.saveLocalSession(null);
    return { error: null };
  }

  getAuthHeaders() {
    const token = this.currentUser?.token || this.getLocalSession()?.token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // Push full app state to Cloudflare D1
  async pushDataToCloud(allData, userId = null) {
    const session = this.currentUser || this.getLocalSession();
    const uid = userId || (session ? session.id : null);
    if (!uid || session?.isGuest) {
      return { success: false, skipped: true, error: null };
    }
    const headers = {
      'Content-Type': 'application/json',
      ...this.getAuthHeaders()
    };
    if (!headers.Authorization) {
      return { success: false, error: 'Session expired. Please sign in again.' };
    }

    try {
      this.isSyncing = true;
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers,
        body: JSON.stringify({ userId: uid, data: allData })
      });
      const json = await res.json();
      this.isSyncing = false;
      if (res.status === 401) {
        return { success: false, error: json.error || 'Session expired. Please sign in again.' };
      }
      return { success: !!json.success, error: json.error || null };
    } catch (err) {
      this.isSyncing = false;
      console.error('Cloudflare push error:', err);
      return { success: false, error: err.message };
    }
  }

  // Pull data from Cloudflare D1
  async pullDataFromCloud(userId = null) {
    const session = this.currentUser || this.getLocalSession();
    const uid = userId || (session ? session.id : null);
    if (!uid || session?.isGuest) {
      return { data: null, updatedAt: null, skipped: true, error: null };
    }
    const headers = this.getAuthHeaders();
    if (!headers.Authorization) {
      return { data: null, error: 'Session expired. Please sign in again.' };
    }

    try {
      const res = await fetch(`/api/sync?userId=${encodeURIComponent(uid)}`, { headers });
      const json = await res.json();
      if (res.status === 401) {
        return { data: null, error: json.error || 'Session expired. Please sign in again.' };
      }
      if (json.error) throw new Error(json.error);
      return { data: json.data, updatedAt: json.updatedAt, error: null };
    } catch (err) {
      console.error('Cloudflare pull error:', err);
      return { data: null, error: err.message };
    }
  }

  // Auto-sync
  subscribeToChanges(userId, callback) {
    this.startAutoSync(callback, 15000);
    return { success: true };
  }

  unsubscribeFromChanges() {
    this.stopAutoSync();
  }

  startAutoSync(callback, intervalMs = 15000) {
    if (this.syncInterval) clearInterval(this.syncInterval);
    this.syncInterval = setInterval(async () => {
      if (this.isSyncing || !this.currentUser) return;
      const { data, error } = await this.pullDataFromCloud();
      if (!error && data && callback) {
        callback(data);
      }
    }, intervalMs);
  }

  stopAutoSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }
}

export const cloudflareSyncService = new CloudflareSyncService();
export const supabaseService = cloudflareSyncService;
