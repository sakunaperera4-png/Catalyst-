import type { OsNotificationItem } from '../data/osEffects';

export interface CaughtSystemNotification {
  title: string;
  body: string;
  category: OsNotificationItem['category'];
  source: string;
}

const CHANNEL_NAME = 'catalyst_system_notifications';
const INTERNAL_FLAG = '__catalystInternalNotif';

function inferCategory(source: string, title: string, body: string): OsNotificationItem['category'] {
  const combined = `${source} ${title} ${body}`.toLowerCase();
  if (combined.includes('study') || combined.includes('pomodoro') || combined.includes('alarm') || combined.includes('task')) {
    return 'study';
  }
  if (combined.includes('music') || combined.includes('track') || combined.includes('video') || combined.includes('audio')) {
    return 'media';
  }
  if (combined.includes('ai') || combined.includes('assistant') || combined.includes('gemini')) {
    return 'ai';
  }
  return 'system';
}

export function emitCatalystSystemNotification(payload: {
  title: string;
  body: string;
  category?: OsNotificationItem['category'];
  source?: string;
}) {
  if (typeof window === 'undefined') return;
  try {
    window.postMessage(
      {
        type: 'CATALYST_SYSTEM_NOTIFICATION',
        payload,
      },
      '*'
    );
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // ignore cross-context errors
  }
}

export function createInternalBrowserNotification(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission !== 'granted') return;
  try {
    const opts: NotificationOptions & Record<string, unknown> = {
      body,
      [INTERNAL_FLAG]: true,
    };
    new window.Notification(title, opts);
  } catch {
    // ignore native Notification errors in restricted iframes
  }
}

/**
 * Installs a catch-all system notification bridge that captures:
 * 1) Any `new window.Notification(...)` created anywhere in the webOS / iframes / extensions
 * 2) Cross-tab BroadcastChannel notifications
 * 3) window.postMessage notification events
 * 4) Service Worker messages
 * 5) Network online/offline connectivity transitions
 */
export function installSystemNotificationCatcher(
  onCapture: (item: CaughtSystemNotification) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const cleanups: Array<() => void> = [];
  const recentKeys = new Map<string, number>();

  const emitDeduped = (item: CaughtSystemNotification) => {
    const key = `${item.title}::${item.body}`.trim();
    const now = Date.now();
    const prev = recentKeys.get(key);
    if (prev && now - prev < 1800) return;
    recentKeys.set(key, now);
    if (recentKeys.size > 50) {
      const first = recentKeys.keys().next().value;
      if (first) recentKeys.delete(first);
    }
    onCapture(item);
  };

  // 1. Intercept native window.Notification constructor while preserving permission API
  const OriginalNotification = window.Notification;
  if (typeof OriginalNotification === 'function') {
    try {
      const WrappedNotification = function (
        this: Notification,
        title: string,
        options?: NotificationOptions & Record<string, unknown>
      ) {
        const isInternal = Boolean(options && options[INTERNAL_FLAG]);
        const bodyText = options?.body || 'System notification received';
        if (!isInternal) {
          emitDeduped({
            title: title || 'System Notification',
            body: bodyText,
            category: inferCategory('browser-notification', title || '', bodyText),
            source: 'Notification API',
          });
        }
        return new OriginalNotification(title, options);
      } as unknown as typeof Notification;

      WrappedNotification.prototype = OriginalNotification.prototype;
      Object.defineProperty(WrappedNotification, 'permission', {
        configurable: true,
        get: () => OriginalNotification.permission,
      });
      if ('maxActions' in OriginalNotification) {
        Object.defineProperty(WrappedNotification, 'maxActions', {
          configurable: true,
          get: () => (OriginalNotification as unknown as { maxActions?: number }).maxActions ?? 2,
        });
      }
      WrappedNotification.requestPermission = (...args) =>
        OriginalNotification.requestPermission.apply(OriginalNotification, args);

      window.Notification = WrappedNotification;
      cleanups.push(() => {
        window.Notification = OriginalNotification;
      });
    } catch {
      // ignore non-configurable Notification in hardened browsers
    }
  }

  // 2. BroadcastChannel listener for cross-tab system alerts
  if ('BroadcastChannel' in window) {
    try {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      const onChannelMsg = (event: MessageEvent) => {
        const data = event.data as Partial<CaughtSystemNotification> | undefined;
        if (!data || (!data.title && !data.body)) return;
        emitDeduped({
          title: data.title || 'System Notification',
          body: data.body || '',
          category: data.category || inferCategory(data.source || '', data.title || '', data.body || ''),
          source: data.source || 'BroadcastChannel',
        });
      };
      channel.addEventListener('message', onChannelMsg);
      cleanups.push(() => {
        channel.removeEventListener('message', onChannelMsg);
        channel.close();
      });
    } catch {
      // ignore BroadcastChannel errors
    }
  }

  // 3. window.postMessage listener for embedded tools / extensions / iframes
  const onWindowMessage = (event: MessageEvent) => {
    const data = event.data as {
      type?: string;
      payload?: Partial<CaughtSystemNotification>;
      title?: string;
      body?: string;
      category?: OsNotificationItem['category'];
      source?: string;
    } | null;
    if (!data || typeof data !== 'object') return;
    if (
      data.type === 'CATALYST_SYSTEM_NOTIFICATION' ||
      data.type === 'SYSTEM_NOTIFICATION' ||
      data.type === 'CATALYST_NOTIFICATION'
    ) {
      const src = data.payload || data;
      if (!src.title && !src.body) return;
      emitDeduped({
        title: src.title || 'System Alert',
        body: src.body || '',
        category: src.category || inferCategory('postMessage', src.title || '', src.body || ''),
        source: src.source || 'System Bridge',
      });
    }
  };
  window.addEventListener('message', onWindowMessage);
  cleanups.push(() => window.removeEventListener('message', onWindowMessage));

  // 4. Service Worker incoming push / notification messages
  if ('serviceWorker' in navigator && navigator.serviceWorker) {
    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        title?: string;
        body?: string;
        category?: OsNotificationItem['category'];
      } | null;
      if (!data || typeof data !== 'object') return;
      if (data.title || data.body) {
        emitDeduped({
          title: data.title || 'Background Service Alert',
          body: data.body || '',
          category: data.category || inferCategory('service-worker', data.title || '', data.body || ''),
          source: 'Service Worker',
        });
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    cleanups.push(() => navigator.serviceWorker.removeEventListener('message', onSwMessage));
  }

  // 5. Connectivity state change alerts
  const onOnline = () =>
    emitDeduped({
      title: 'Network Connected',
      body: 'Internet connection restored — syncing alerts & media.',
      category: 'system',
      source: 'Connectivity',
    });
  const onOffline = () =>
    emitDeduped({
      title: 'Offline Mode Active',
      body: 'Network disconnected — local workspace & study data remain available.',
      category: 'system',
      source: 'Connectivity',
    });
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  cleanups.push(() => {
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
  });

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
