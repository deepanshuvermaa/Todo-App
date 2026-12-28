// Unified Push Notification & Live Activity Card Dispatcher

const listeners = new Set();

export function subscribeLiveNotifications(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitLiveBanner(payload) {
  const notification = {
    id: `push-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    appLabel: payload.appLabel || 'LIFE',
    category: payload.category || 'Workspace',
    title: payload.title || 'Notification',
    headline: payload.headline || payload.title || 'Update ready',
    subtitle: payload.subtitle || '',
    badgeText: payload.badgeText || null,
    badgeTone: payload.badgeTone || 'emerald', // emerald | indigo | amber | rose
    progress: typeof payload.progress === 'number' ? payload.progress : null,
    steps: Array.isArray(payload.steps) ? payload.steps : null, // e.g. [{ label, done, active }]
    activeStep: typeof payload.activeStep === 'number' ? payload.activeStep : null,
    actionLabel: payload.actionLabel || null,
    url: payload.url || null,
    durationMs: payload.durationMs ?? 7000,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  listeners.forEach((fn) => {
    try {
      fn(notification);
    } catch { /* ignore */ }
  });
  return notification;
}

export async function pushLiveNotification(payload = {}) {
  const banner = emitLiveBanner(payload);

  // Also dispatch native OS / PWA Service Worker notification if granted
  try {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const osTitle = payload.osTitle || `${banner.appLabel} · ${banner.headline}`;
      const osBody = payload.subtitle || payload.headline || '';
      const options = {
        body: osBody,
        icon: '/pwa-192x192.png?v=5',
        badge: '/favicon.svg?v=8',
        tag: payload.tag || 'life-live-push',
        renotify: true,
        requireInteraction: !!payload.requireInteraction,
        vibrate: [240, 120, 240],
        data: { url: payload.url || '/' }
      };

      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) {
          await reg.showNotification(osTitle, options);
          return banner;
        }
      }
      new Notification(osTitle, options);
    }
  } catch (e) {
    console.warn('Native notification fallback:', e);
  }

  return banner;
}

export async function requestNotificationAccess() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}
