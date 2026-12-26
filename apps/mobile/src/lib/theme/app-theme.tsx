import { useColorScheme, vars } from "nativewind";
import { type ReactNode, useLayoutEffect } from "react";
import { Platform, View } from "react-native";
import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

import { APP_THEMES, type AppTheme, THEMES, toCssVariables } from "./index";

export const useAppThemeStore = createPersistedStore({
  name: "appTheme",
  version: 1,
  schema: z.object({ theme: z.enum(APP_THEMES) }),
  initialState: { theme: "ocean" as AppTheme },
  actions: (set) => ({
    choose(theme: AppTheme) {
      set({ theme });
    },
  }),
});

/** For what takes a color itself instead of a class name. */
export function useAppColors() {
  const theme = useAppThemeStore((state) => state.theme);
  const { colorScheme } = useColorScheme();
  return THEMES[theme][colorScheme ?? "light"];
}

/** Gives the class names in it the colors of the chosen theme. */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const variables = toCssVariables(useAppColors());

  useLayoutEffect(() => {
    if (Platform.OS !== "web") return;
    // A browser shows modals outside of the app's own element.
    for (const [name, value] of Object.entries(variables)) {
      document.documentElement.style.setProperty(name, value);
    }
  }, [variables]);

  return (
    <View
      className="flex-1"
      style={Platform.OS === "web" ? undefined : vars(variables)}
    >
      {children}
    </View>
  );
}
