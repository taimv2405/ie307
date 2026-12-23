import * as Notifications from "expo-notifications";
import { AndroidImportance, IosAuthorizationStatus } from "expo-notifications";
import { Platform } from "react-native";

import { logger } from "@/lib/logger";

import {
  isReminderUrl,
  REMINDER_ID_PREFIX,
  type ReminderRequest,
  type ReminderUrl,
} from "./plan";

const CHANNEL_ID = "study-reminders";
const TEST_ID = "study-reminder-test";
const TEST_DELAY_SECONDS = 5;

/** expo-notifications has no web version. */
export const remindersSupported =
  Platform.OS === "android" || Platform.OS === "ios";

/** A reminder that arrives while the app is open shows as a banner too. */
export function showRemindersInForeground() {
  if (!remindersSupported) {
    return;
  }
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      // On Android a silent notification also skips the banner.
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel(name: string) {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name,
      importance: AndroidImportance.HIGH,
    });
  }
}

function isAllowed(status: Notifications.NotificationPermissionsStatus) {
  return (
    status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL
  );
}

export async function hasReminderPermission() {
  if (!remindersSupported) {
    return false;
  }
  return isAllowed(await Notifications.getPermissionsAsync());
}

/** Asks only once the learner turns reminders on. */
export async function requestReminderPermission(channelName: string) {
  if (!remindersSupported) {
    return false;
  }
  // Android 13 and later show the prompt only once a channel exists.
  await ensureChannel(channelName);
  const current = await Notifications.getPermissionsAsync();
  if (isAllowed(current)) {
    return true;
  }
  if (!current.canAskAgain) {
    return false;
  }
  return isAllowed(await Notifications.requestPermissionsAsync());
}

async function replaceNow(requests: ReminderRequest[], channelName: string) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter(({ identifier }) => identifier.startsWith(REMINDER_ID_PREFIX))
      .map(({ identifier }) =>
        Notifications.cancelScheduledNotificationAsync(identifier),
      ),
  );
  if (requests.length === 0 || !(await hasReminderPermission())) {
    return;
  }
  await ensureChannel(channelName);
  for (const { id, at, title, body, url } of requests) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, data: { url } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: CHANNEL_ID,
      },
    });
  }
}

let queue = Promise.resolve();

/**
 * Swaps every scheduled study reminder for `requests`, an empty list cancels
 * them. Calls run one after another, so a quick second change cannot leave a
 * reminder from the first one behind.
 */
export function replaceReminders(
  requests: ReminderRequest[],
  channelName: string,
) {
  if (!remindersSupported) {
    return Promise.resolve();
  }
  queue = queue
    .then(() => replaceNow(requests, channelName))
    .catch((error: unknown) => {
      logger.error("Could not schedule study reminders", error);
    });
  return queue;
}

type TestReminder = {
  title: string;
  body: string;
  channelName: string;
};

/** Lets the learner see a reminder arrive, and tap it, a few seconds later. */
export async function sendTestReminder({
  title,
  body,
  channelName,
}: TestReminder) {
  if (!(await requestReminderPermission(channelName))) {
    return false;
  }
  const url: ReminderUrl = "/review";
  await Notifications.scheduleNotificationAsync({
    identifier: TEST_ID,
    content: { title, body, data: { url } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: TEST_DELAY_SECONDS,
      channelId: CHANNEL_ID,
    },
  });
  return true;
}

/**
 * Calls `open` with the screen of a tapped reminder, also for the tap that
 * started the app. Returns a function that stops listening.
 */
export function onReminderOpened(open: (url: ReminderUrl) => void) {
  if (!remindersSupported) {
    return () => {};
  }
  let listening = true;
  // The tap that started the app may also reach the listener.
  const handled = new Set<string>();

  function handle(response: Notifications.NotificationResponse | null) {
    if (
      !listening ||
      response === null ||
      response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
      return;
    }
    const { request, date } = response.notification;
    const key = `${request.identifier}@${date}`;
    if (handled.has(key)) {
      return;
    }
    handled.add(key);
    const url = request.content.data?.url;
    if (isReminderUrl(url)) {
      open(url);
    }
    void Notifications.clearLastNotificationResponseAsync();
  }

  void Notifications.getLastNotificationResponseAsync().then(handle);
  const subscription =
    Notifications.addNotificationResponseReceivedListener(handle);

  return () => {
    listening = false;
    subscription.remove();
  };
}
