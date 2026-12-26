import Constants from "expo-constants";
import type { PermissionStatus } from "expo-notifications";
import { Platform } from "react-native";
import { z } from "zod";

import i18n from "@/lib/i18n";
import { logger } from "@/lib/logger";

import {
  type NotificationTarget,
  notificationTargetSchema,
} from "./notification-target";

type Library = typeof import("expo-notifications");

export type NotificationPermission =
  | `${PermissionStatus}`
  /** This device or browser cannot show any. */
  | "unsupported";

export type AppNotification = {
  title: string;
  body: string;
  target: NotificationTarget;
};

const CHANNEL_ID = "messages";

let library: Promise<Library | null> | null = null;

/**
 * Loaded on demand: importing it throws in an app that was built before it was
 * added.
 */
function loadLibrary(): Promise<Library | null> {
  library ??= import("expo-notifications")
    .then(async (notifications) => {
      // The app shows its own banner while it is open.
      notifications.setNotificationHandler({
        handleNotification: () =>
          Promise.resolve({
            shouldShowBanner: false,
            shouldShowList: false,
            shouldPlaySound: false,
            shouldSetBadge: false,
          }),
      });
      if (Platform.OS === "android") {
        await notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: i18n.t("notifications.channel"),
          importance: notifications.AndroidImportance.HIGH,
        });
      }
      return notifications;
    })
    .catch((error: unknown) => {
      logger.error("notifications are not available", error);
      return null;
    });
  return library;
}

export async function getPermission(): Promise<NotificationPermission> {
  const notifications = await loadLibrary();
  if (!notifications) return "unsupported";
  return (await notifications.getPermissionsAsync()).status;
}

export async function requestPermission(): Promise<NotificationPermission> {
  const notifications = await loadLibrary();
  if (!notifications) return "unsupported";
  return (await notifications.requestPermissionsAsync()).status;
}

export async function showSystemNotification({
  title,
  body,
  target,
}: AppNotification) {
  const notifications = await loadLibrary();
  await notifications?.scheduleNotificationAsync({
    content: { title, body, data: target },
    trigger: Platform.OS === "android" ? { channelId: CHANNEL_ID } : null,
  });
}

/** Where the server can reach this phone, once push is set up for the app. */
export async function getPushToken(): Promise<string | null> {
  const projectId = z
    .object({ eas: z.object({ projectId: z.string() }) })
    .safeParse(Constants.expoConfig?.extra).data?.eas.projectId;
  if (!projectId) return null;
  try {
    const notifications = await loadLibrary();
    const token = await notifications?.getExpoPushTokenAsync({ projectId });
    return token?.data ?? null;
  } catch (error) {
    logger.error("could not get a push token", error);
    return null;
  }
}

/** Also reports the notification that opened the app. */
export function onNotificationOpened(
  open: (target: NotificationTarget) => void,
): () => void {
  let isActive = true;
  let subscription: { remove: () => void } | undefined;
  void loadLibrary().then((notifications) => {
    if (!isActive || !notifications) return;

    function handle(data: unknown) {
      const parsed = notificationTargetSchema.safeParse(data);
      if (parsed.success) open(parsed.data);
    }
    const first = notifications.getLastNotificationResponse();
    if (first) {
      notifications.clearLastNotificationResponse();
      handle(first.notification.request.content.data);
    }
    subscription = notifications.addNotificationResponseReceivedListener(
      (response) => {
        notifications.clearLastNotificationResponse();
        handle(response.notification.request.content.data);
      },
    );
  });
  return () => {
    isActive = false;
    subscription?.remove();
  };
}
