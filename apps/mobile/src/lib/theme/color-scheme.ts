import { colorScheme } from "nativewind";
import {
  Appearance,
  AppState,
  type NativeEventSubscription,
  Platform,
} from "react-native";
import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

export const APP_COLOR_SCHEMES = ["system", "light", "dark"] as const;

export type AppColorScheme = (typeof APP_COLOR_SCHEMES)[number];

function applyColorScheme(preference: AppColorScheme) {
  // On web NativeWind only toggles the "dark" class for an explicit scheme, so
  // resolve the system one here to keep the CSS and useColorScheme in sync.
  if (Platform.OS === "web" && preference === "system") {
    colorScheme.set(Appearance.getColorScheme() === "dark" ? "dark" : "light");
    return;
  }
  colorScheme.set(preference);
}

export const useColorSchemeStore = createPersistedStore({
  name: "colorScheme",
  version: 1,
  schema: z.object({ preference: z.enum(APP_COLOR_SCHEMES) }),
  initialState: { preference: "light" as AppColorScheme },
  actions: (set) => ({
    choose(preference: AppColorScheme) {
      set({ preference });
      applyColorScheme(preference);
    },
  }),
});

let appStateSubscription: NativeEventSubscription | undefined;

export function initColorScheme() {
  applyColorScheme(useColorSchemeStore.getState().preference);

  // On web NativeWind resets to the system scheme once its stylesheet attaches,
  // which happens right after this module runs.
  if (Platform.OS === "web") {
    setTimeout(() => {
      applyColorScheme(useColorSchemeStore.getState().preference);
    }, 0);
  }

  // expo-system-ui resets the native night mode to follow the system whenever
  // the Android activity is recreated (e.g. after a font scale change), while JS
  // keeps running, so re-apply the saved preference when the app becomes active.
  appStateSubscription?.remove();
  appStateSubscription = AppState.addEventListener("change", (nextAppState) => {
    if (nextAppState === "active") {
      applyColorScheme(useColorSchemeStore.getState().preference);
    }
  });
}

export function useColorSchemePreference() {
  return useColorSchemeStore((state) => state.preference);
}

export function useSetColorSchemePreference() {
  return useColorSchemeStore((state) => state.actions.choose);
}
