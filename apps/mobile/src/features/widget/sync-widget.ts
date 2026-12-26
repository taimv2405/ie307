import { AppState } from "react-native";
import { registerWidgetTaskHandler } from "react-native-android-widget";

import { useAuthStore } from "@/lib/auth";
import i18n from "@/lib/i18n";
import { useLearningLanguageStore } from "@/lib/learning/learning-language";
import { logger } from "@/lib/logger";
import { useAppThemeStore } from "@/lib/theme/app-theme";
import { useColorSchemeStore } from "@/lib/theme/color-scheme";
import { usePhraseStore, useTodayStore } from "@/lib/today/today-store";

import { handleWidgetTask, updateReviewWidgets } from "./widget-task-handler";

let isScheduled = false;

function scheduleUpdate() {
  if (isScheduled || AppState.currentState !== "active") {
    return;
  }
  isScheduled = true;
  setTimeout(() => {
    isScheduled = false;
    updateReviewWidgets().catch((error: unknown) =>
      logger.error("widget: failed to update", error),
    );
  }, 0);
}

registerWidgetTaskHandler(handleWidgetTask);

useAuthStore.subscribe(scheduleUpdate);
useTodayStore.subscribe(scheduleUpdate);
usePhraseStore.subscribe(scheduleUpdate);
useLearningLanguageStore.subscribe(scheduleUpdate);
useColorSchemeStore.subscribe(scheduleUpdate);
useAppThemeStore.subscribe(scheduleUpdate);
i18n.on("languageChanged", scheduleUpdate);
AppState.addEventListener("change", scheduleUpdate);
scheduleUpdate();
