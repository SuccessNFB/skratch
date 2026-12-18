/**
 * Device notifications, without a server: the browser's Notification API,
 * available while the app is open (a background tab still counts). Permission
 * is asked once, from a click; the choice and the OS permission both persist.
 *
 * Shown through the service worker when one can register: Chrome Android
 * refuses `new Notification`, but accepts the worker's showNotification.
 */

export const NOTIFICATIONS_CHANGED_EVENT = "agentsdr:device-notifications-changed";
const STORAGE_KEY = "agentsdr-device-notifications";

export type DevicePermission = NotificationPermission | "unsupported";

export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && typeof window.Notification !== "undefined";
}

export function notificationPermission(): DevicePermission {
  return notificationsSupported() ? Notification.permission : "unsupported";
}

export function readNotificationsEnabled(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

export function setNotificationsEnabled(on: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Private mode or blocked storage: the setting lasts this page only.
  }
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}

/** Ask the browser once. Must be called from a click (browsers ignore it otherwise). */
export async function askNotificationPermission(): Promise<DevicePermission> {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

let worker: Promise<ServiceWorkerRegistration | null> | null = null;

/** The worker that can show a notification on a phone; null where it cannot register. */
function notificationWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return Promise.resolve(null);
  worker ??= navigator.serviceWorker
    .register("/sw.js")
    .then(() => navigator.serviceWorker.ready)
    .catch(() => null);
  return worker;
}

export async function showDeviceNotification(
  title: string,
  body: string,
  options: { tag?: string; href?: string } = {},
): Promise<boolean> {
  if (notificationPermission() !== "granted") return false;
  const href = options.href ?? "/crm/actions";
  const tag = options.tag ?? "agentsdr-action";
  const registration = await notificationWorker();
  if (registration) {
    try {
      await registration.showNotification(title, { body, tag, icon: "/icon.svg", data: { href } });
      return true;
    } catch {
      // Fall through to the constructor (desktop browsers that refused the worker).
    }
  }
  try {
    const notification = new Notification(title, { body, tag, icon: "/icon.svg" });
    notification.onclick = () => {
      window.focus();
      window.location.assign(href);
      notification.close();
    };
    return true;
  } catch {
    // A browser that refuses both paths; the in-app badge still updates.
    return false;
  }
}

type BadgeNavigator = Navigator & {
  setAppBadge?: (contents?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

/** The dot on the app icon, where the system supports it (Mac, Windows, Android, iOS PWA). */
export function setAppBadge(count: number): void {
  if (typeof navigator === "undefined") return;
  const nav = navigator as BadgeNavigator;
  try {
    if (count > 0) void nav.setAppBadge?.(count).catch(() => {});
    else void nav.clearAppBadge?.().catch(() => {});
  } catch {
    // No badge support: nothing else to do.
  }
}
