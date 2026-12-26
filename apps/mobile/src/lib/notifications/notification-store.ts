import { z } from "zod";
import { create } from "zustand";

import { createPersistedStore } from "@/lib/persisted-store";

import {
  getPermission,
  type NotificationPermission,
  requestPermission,
} from "./system-notifications";

const notificationSettingsSchema = z.object({
  isEnabled: z.boolean(),
  /** Whether the learner put off the question in the list of chats. */
  isPromptDismissed: z.boolean(),
});

/** Belongs to the device, not to one of the accounts on it. */
export const useNotificationSettings = createPersistedStore({
  name: "appNotifications",
  version: 1,
  schema: notificationSettingsSchema,
  initialState: { isEnabled: true, isPromptDismissed: false },
  actions: (set) => ({
    setEnabled(isEnabled: boolean) {
      set({ isEnabled });
    },
    dismissPrompt() {
      set({ isPromptDismissed: true });
    },
  }),
});

/** What the phone or browser allows. Null until it has answered. */
export const useNotificationPermission = create<{
  permission: NotificationPermission | null;
}>(() => ({ permission: null }));

export async function refreshNotificationPermission() {
  useNotificationPermission.setState({ permission: await getPermission() });
}

/** Asks, or does nothing when the learner has already answered before. */
export async function askForNotifications() {
  const permission = await requestPermission();
  useNotificationPermission.setState({ permission });
  return permission;
}
