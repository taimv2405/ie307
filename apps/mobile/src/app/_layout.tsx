import "@/global.css";
import "@/lib/i18n";

import { PortalHost } from "@rn-primitives/portal";
import { QueryClientProvider } from "@tanstack/react-query";
import { NavigationBar } from "expo-navigation-bar";
import { Stack } from "expo-router";
import { ThemeProvider } from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useColorScheme } from "nativewind";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { ToastOutlet } from "@/components/toast";
import { useIsAuthenticated } from "@/lib/auth";
import { queryClient } from "@/lib/query-client";
import { NAV_THEME } from "@/lib/theme";
import { initColorScheme } from "@/lib/theme/color-scheme";

export { ErrorBoundary } from "expo-router";

WebBrowser.maybeCompleteAuthSession();
initColorScheme();

// The Android header title defaults to AppCompat's 20dp (14dp in landscape),
// which ignores the system font size. An explicit fontSize is applied in sp,
// so the title scales with the user's font setting.
const STACK_SCREEN_OPTIONS = Platform.select({
  android: { headerTitleStyle: { fontSize: 20 } },
  default: {},
});

export default function RootLayout() {
  const { colorScheme } = useColorScheme();
  const isAuthenticated = useIsAuthenticated();
  const systemBarStyle = isAuthenticated
    ? colorScheme === "dark"
      ? "light"
      : "dark"
    : "dark";

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView>
        <ThemeProvider value={NAV_THEME[colorScheme ?? "light"]}>
          <StatusBar style={systemBarStyle} />
          <NavigationBar style={systemBarStyle} />
          <Stack screenOptions={STACK_SCREEN_OPTIONS}>
            <Stack.Screen name="auth/google" options={{ headerShown: false }} />
            <Stack.Protected guard={isAuthenticated}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack.Protected>
            <Stack.Protected guard={!isAuthenticated}>
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            </Stack.Protected>
          </Stack>
          <PortalHost />
          <ToastOutlet />
        </ThemeProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
