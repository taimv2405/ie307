import "@/global.css";
import "@/lib/i18n";

import { PortalHost } from "@rn-primitives/portal";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { NavigationBar } from "expo-navigation-bar";
import { Stack } from "expo-router";
import {
  getFocusedRouteNameFromRoute,
  ThemeProvider,
} from "expo-router/react-navigation";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useColorScheme } from "nativewind";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { ToastOutlet } from "@/components/toast";
import { ClimbNews } from "@/features/climb/climb-news";
import { ExamSyncBridge } from "@/features/exam/exam-sync-bridge";
import { NotificationBridge } from "@/features/notifications/notification-bridge";
import { NewStampBridge } from "@/features/stamps/new-stamp-bridge";
import { useAuthUser, useCanEnterApp } from "@/lib/auth";
import { usePendingLink } from "@/lib/pending-link";
import { queryClient } from "@/lib/query-client";
import { SocialRealtimeBridge } from "@/lib/social/social-ws";
import { getNavTheme } from "@/lib/theme";
import { AppThemeProvider, useAppColors } from "@/lib/theme/app-theme";
import { initColorScheme } from "@/lib/theme/color-scheme";
import { APP_FONT_FAMILY, APP_FONTS } from "@/lib/theme/fonts";

export { ErrorBoundary } from "expo-router";

WebBrowser.maybeCompleteAuthSession();
initColorScheme();
void SplashScreen.preventAutoHideAsync();

// The Android header title defaults to AppCompat's 20dp (14dp in landscape),
// which ignores the system font size. An explicit fontSize is applied in sp,
// so the title scales with the user's font setting.
const STACK_SCREEN_OPTIONS = {
  headerShadowVisible: false,
  headerTitleStyle: {
    fontFamily: APP_FONT_FAMILY,
    fontWeight: "800",
    ...Platform.select({ android: { fontSize: 20 } }),
  },
} as const;

export default function RootLayout() {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const navTheme = getNavTheme(useAppColors(), colorScheme ?? "light");
  const canEnterApp = useCanEnterApp();
  const needsSetup = useAuthUser()?.needsSetup === true;
  usePendingLink(canEnterApp && !needsSetup);
  const [fontsLoaded, fontError] = useFonts(APP_FONTS);
  // A failed font load falls back to the system font instead of blocking.
  const isReady = fontsLoaded || fontError !== null;
  const systemBarStyle = canEnterApp
    ? colorScheme === "dark"
      ? "light"
      : "dark"
    : "dark";

  useEffect(() => {
    if (isReady) {
      SplashScreen.hide();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SocialRealtimeBridge />
      <GestureHandlerRootView>
        <AppThemeProvider>
          <ThemeProvider value={navTheme}>
            <StatusBar style={systemBarStyle} />
            <NavigationBar style={systemBarStyle} />
            <Stack
              screenOptions={{
                ...STACK_SCREEN_OPTIONS,
                headerStyle: { backgroundColor: navTheme.colors.background },
              }}
            >
              <Stack.Screen
                name="auth/google"
                options={{ headerShown: false }}
              />
              <Stack.Protected guard={canEnterApp && !needsSetup}>
                <Stack.Screen
                  name="(tabs)"
                  // The title labels the back button of the screens above the tabs.
                  options={({ route }) => ({
                    headerShown: false,
                    title:
                      getFocusedRouteNameFromRoute(route) === "match"
                        ? t("nav.match")
                        : t("nav.ranking"),
                  })}
                />
                <Stack.Screen
                  name="focus"
                  options={{ title: t("focus.title") }}
                />
                <Stack.Screen name="cards" />
                <Stack.Screen name="chats" />
                <Stack.Screen name="stamps" />
                <Stack.Screen
                  name="climb/[floor]"
                  options={{ headerShown: false }}
                />
                <Stack.Screen name="climb/week" />
                <Stack.Screen
                  name="look"
                  // Swiping back would skip the question about unsaved changes.
                  options={{ headerShown: false, gestureEnabled: false }}
                />
                <Stack.Screen name="pack/[activity]" />
                <Stack.Screen name="readings/index" />
                <Stack.Screen name="readings/[id]" />
                <Stack.Screen name="readings/import" />
                <Stack.Screen name="review" options={{ headerShown: false }} />
                <Stack.Screen
                  name="exam-session"
                  // Swiping back would skip the question about the answers.
                  options={{ headerShown: false, gestureEnabled: false }}
                />
                <Stack.Screen name="exam-history" />
                <Stack.Screen name="intro" options={{ headerShown: false }} />
                <Stack.Screen
                  name="study-quiz"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="kanji-writing"
                  // Swiping back would take the strokes from the left edge.
                  options={{ headerShown: false, gestureEnabled: false }}
                />
                <Stack.Screen
                  name="chat/[roomId]"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="game/[roomId]"
                  // Swiping back would give up the game without asking.
                  options={{ headerShown: false, gestureEnabled: false }}
                />
              </Stack.Protected>
              <Stack.Protected guard={canEnterApp && needsSetup}>
                <Stack.Screen name="setup" options={{ headerShown: false }} />
              </Stack.Protected>
              <Stack.Protected guard={!canEnterApp}>
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              </Stack.Protected>
              {/* Last, or signing in and out could land on it. */}
              <Stack.Screen name="legal/[document]" />
            </Stack>
            <PortalHost />
            <NotificationBridge />
            <ExamSyncBridge />
            <NewStampBridge />
            <ClimbNews />
            <ToastOutlet />
          </ThemeProvider>
        </AppThemeProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
