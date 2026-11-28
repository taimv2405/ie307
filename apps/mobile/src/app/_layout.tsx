import "@/global.css";
import "@/lib/i18n";

import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import { ThemeProvider } from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { Platform } from "react-native";

import { NAV_THEME } from "@/lib/theme";

export { ErrorBoundary } from "expo-router";

// The Android header title defaults to AppCompat's 20dp (14dp in landscape),
// which ignores the system font size. An explicit fontSize is applied in sp,
// so the title scales with the user's font setting.
const STACK_SCREEN_OPTIONS = Platform.select({
  android: { headerTitleStyle: { fontSize: 20 } },
  default: {},
});

export default function RootLayout() {
  const { colorScheme } = useColorScheme();

  return (
    <ThemeProvider value={NAV_THEME[colorScheme ?? "light"]}>
      <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={STACK_SCREEN_OPTIONS} />
      <PortalHost />
    </ThemeProvider>
  );
}
