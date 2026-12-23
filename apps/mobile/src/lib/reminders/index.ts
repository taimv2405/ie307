import { router } from "expo-router";
import { useEffect, useEffectEvent } from "react";
import { useTranslation } from "react-i18next";

import { useLearningCards } from "@/lib/learning";
import { useLearningPreferences } from "@/lib/learning/preferences";
import { useTodayKey } from "@/lib/today/dates";

import {
  onReminderOpened,
  remindersSupported,
  replaceReminders,
} from "./notifications";
import { describeReminder, planReminders } from "./plan";

export { minutesUntilReminder } from "./plan";

export {
  hasReminderPermission,
  remindersSupported,
  requestReminderPermission,
  sendTestReminder,
  showRemindersInForeground,
} from "./notifications";

const SYNC_DELAY_MS = 1000;

/**
 * Keeps the scheduled reminders in step with the settings and the cards of
 * the current language. Signed out, or with reminders off, it cancels them.
 */
export function useStudyReminders(signedIn: boolean) {
  const { t, i18n } = useTranslation();
  const { reminderEnabled, reminderMinutes } = useLearningPreferences();
  const cards = useLearningCards();
  // A new day moves the scheduled week on.
  const todayKey = useTodayKey();
  const active = signedIn && reminderEnabled;
  // The cards are a new list on every render, so compare what the text uses.
  const cardKey = cards
    .map(({ headword, dueOn }) => `${dueOn} ${headword}`)
    .join("\n");

  const sync = useEffectEvent(() => {
    const plan = active
      ? planReminders({ now: new Date(), minutes: reminderMinutes, cards })
      : [];
    void replaceReminders(
      plan.map((reminder) => describeReminder(reminder, t)),
      t("reminders.channelName"),
    );
  });

  useEffect(() => {
    if (!remindersSupported) {
      return;
    }
    // Lets a burst of changes, such as a review session, settle first.
    const timer = setTimeout(sync, SYNC_DELAY_MS);
    return () => clearTimeout(timer);
  }, [active, reminderMinutes, cardKey, todayKey, i18n.language]);
}

/** Opens the screen a tapped reminder points at. */
export function useOpenTappedReminders(signedIn: boolean) {
  useEffect(() => {
    if (!signedIn) {
      return;
    }
    // Goes back to the screen when it is open already, instead of stacking it.
    return onReminderOpened((url) => router.navigate(url));
  }, [signedIn]);
}
