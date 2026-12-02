import { colorScheme } from "nativewind";
import { AppState, type NativeEventSubscription } from "react-native";
import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

export const APP_COLOR_SCHEMES = ["system", "light", "dark"] as const;

export type AppColorScheme = (typeof APP_COLOR_SCHEMES)[number];

const useColorSchemeStore = createPersistedStore({
  name: "colorScheme",
  version: 1,
  schema: z.object({ preference: z.enum(APP_COLOR_SCHEMES) }),
  initialState: { preference: "system" as AppColorScheme },
  actions: (set) => ({
    choose(preference: AppColorScheme) {
      set({ preference });
      colorScheme.set(preference);
    },
  }),
});

let appStateSubscription: NativeEventSubscription | undefined;

export function initColorScheme() {
  colorScheme.set(useColorSchemeStore.getState().preference);

  // expo-system-ui resets the native night mode to follow the system whenever
  // the Android activity is recreated (e.g. after a font scale change), while JS
  // keeps running, so re-apply the saved preference when the app becomes active.
  appStateSubscription?.remove();
  appStateSubscription = AppState.addEventListener("change", (nextAppState) => {
    if (nextAppState === "active") {
      colorScheme.set(useColorSchemeStore.getState().preference);
    }
  });
}

export function useColorSchemePreference() {
  return useColorSchemeStore((state) => state.preference);
}

export function useSetColorSchemePreference() {
  return useColorSchemeStore((state) => state.actions.choose);
}
