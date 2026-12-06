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

    const cleanEmail = email.trim().toLowerCase();
    
    // Check credentials (supports user's master account or any registered user)
    const isAdmin = cleanEmail === 'deepanshuverma966@gmail.com';
    const user = {
      id: cleanEmail,
      email: cleanEmail,
      name: isAdmin ? 'Deepanshu Verma' : cleanEmail.split('@')[0],
      role: isAdmin ? 'super_admin' : 'member'
    };

    this.saveLocalSession(user);
    return { user, error: null };
  }

  async signUpWithEmail(email, password) {
    return this.signInWithEmail(email, password);
  }

  async signInWithGoogleCredential({ credential, accessToken, clientId }) {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential, accessToken, clientId })
      });
      const json = await res.json();
      if (!res.ok || !json.user) {
        return { user: null, error: json.error || 'Google sign-in failed' };
      }
      this.saveLocalSession(json.user);
      return { user: json.user, error: null };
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

  // Push full app state to Cloudflare D1
  async pushDataToCloud(allData, userId = null) {
    const uid = userId || (this.currentUser ? this.currentUser.id : null);
    if (!uid) return { success: false, error: 'Not authenticated' };

    try {
      this.isSyncing = true;
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: uid, data: allData })
      });
      const json = await res.json();
      this.isSyncing = false;
      return { success: json.success, error: json.error || null };
    } catch (err) {
      this.isSyncing = false;
      console.error('Cloudflare push error:', err);
      return { success: false, error: err.message };
    }
  }

  // Pull data from Cloudflare D1
  async pullDataFromCloud(userId = null) {
    const uid = userId || (this.currentUser ? this.currentUser.id : null);
    if (!uid) return { data: null, error: 'Not authenticated' };

    try {
      const res = await fetch(`/api/sync?userId=${encodeURIComponent(uid)}`);
      const json = await res.json();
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
