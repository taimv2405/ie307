import { type NotificationTarget, toTargetKey } from "./notification-target";

export type NotificationPermission =
  | "granted"
  | "denied"
  | "undetermined"
  /** This device or browser cannot show any. */
  | "unsupported";

export type AppNotification = {
  title: string;
  body: string;
  target: NotificationTarget;
};

let openTarget: ((target: NotificationTarget) => void) | null = null;

function toPermission(
  permission: globalThis.NotificationPermission,
): NotificationPermission {
  return permission === "default" ? "undetermined" : permission;
}

export function getPermission(): Promise<NotificationPermission> {
  return Promise.resolve(
    "Notification" in globalThis
      ? toPermission(Notification.permission)
      : "unsupported",
  );
}

export async function requestPermission(): Promise<NotificationPermission> {
  if (!("Notification" in globalThis)) return "unsupported";
  return toPermission(await Notification.requestPermission());
}

/** Browsers cannot show a notification at a later time. */
export function scheduleReminders(): Promise<void> {
  return Promise.resolve();
}

export async function showSystemNotification({
  title,
  body,
  target,
}: AppNotification) {
  if ((await getPermission()) !== "granted") return;
  try {
    // One per chat, the newest message replaces the one before.
    const notification = new Notification(title, {
      body,
      tag: toTargetKey(target),
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
      openTarget?.(target);
    };
  } catch {
    // Browsers on Android only allow this from a service worker.
  }
}

/** A closed website cannot be reached. */
export function getPushToken(): Promise<string | null> {
  return Promise.resolve(null);
}

export function onNotificationOpened(
  open: (target: NotificationTarget) => void,
): () => void {
  openTarget = open;
  return () => {
    openTarget = null;
  };
}
