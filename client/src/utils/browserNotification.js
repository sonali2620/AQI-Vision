/**
 * Browser Notification Helper for AQI Vision
 * Requests permission appropriately and triggers desktop notifications for high pollution alerts.
 */

export async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    try {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (e) {
      console.warn('[Notification] Permission request failed:', e);
      return false;
    }
  }

  return false;
}

export function sendBrowserNotification(title, options = {}) {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return null;
  }

  try {
    return new Notification(title, {
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      ...options
    });
  } catch (e) {
    console.warn('[Notification] Trigger failed:', e);
    return null;
  }
}

