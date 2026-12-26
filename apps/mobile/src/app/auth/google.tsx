import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { toast } from "sonner-native";

import { useAuthActions } from "@/lib/auth";
import { signInWithGoogleCredentials } from "@/lib/auth/auth-api";
import {
  consumePendingOAuthState,
  extractGoogleOAuthResult,
  GoogleAuthError,
} from "@/lib/auth/google-auth";

WebBrowser.maybeCompleteAuthSession();

export default function GoogleOAuthCallbackScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { setSession } = useAuthActions();

  useEffect(() => {
    const completed = WebBrowser.maybeCompleteAuthSession();
    if (completed.type === "success") {
      return;
    }

    if (Platform.OS !== "web" || typeof window === "undefined") {
      router.replace("/(auth)");
      return;
    }

    // If opened in a popup, let maybeCompleteAuthSession close it without running twice.
    if (window.opener && window.opener !== window) {
      return;
    }

    const currentUrl = window.location.href;
    let active = true;

    async function completeRedirectSignIn() {
      try {
        const pending = consumePendingOAuthState();
        const oauthResult = extractGoogleOAuthResult(currentUrl, pending);
        const session = await signInWithGoogleCredentials(oauthResult);
        if (!active) return;
        setSession(session);
        toast.success(
          t("auth.toast.googleSuccess", { name: session.user.name }),
        );
        // The welcome card there is the way into the app.
        router.replace("/(auth)");
      } catch (error) {
        if (!active) return;
        if (error instanceof GoogleAuthError && error.code === "CANCELLED") {
          router.replace("/(auth)");
          return;
        }
        const msg =
          error instanceof Error
            ? error.message
            : t("auth.errors.googleFailed");
        toast.error(msg);
        router.replace("/(auth)");
      }
    }

    void completeRedirectSignIn();
    return () => {
      active = false;
    };
  }, [router, setSession, t]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#6A57F2" />
      <Text style={styles.label}>{t("auth.googleCallbackLoading")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    backgroundColor: "#F4F2EE",
    padding: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#57535F",
    textAlign: "center",
  },
});
