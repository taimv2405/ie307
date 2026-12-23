// The web build never loads expo-notifications: it has no web version, and
// importing it there only logs a warning.
import type { ReminderRequest, ReminderUrl } from "./plan";

export const remindersSupported = false;

export function showRemindersInForeground() {}

export async function hasReminderPermission() {
  return false;
}

export async function requestReminderPermission(_channelName: string) {
  return false;
}

export function replaceReminders(
  _requests: ReminderRequest[],
  _channelName: string,
) {
  return Promise.resolve();
}

export async function sendTestReminder(_reminder: {
  title: string;
  body: string;
  channelName: string;
}) {
  return false;
}

export function onReminderOpened(_open: (url: ReminderUrl) => void) {
  return () => {};
}
