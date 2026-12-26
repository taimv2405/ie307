// Lucian UX/UI Prompt #290 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#290

import { BellRing } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import Animated from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useMotionMs } from "@/lib/motion";
import {
  askForNotifications,
  useNotificationPermission,
  useNotificationSettings,
} from "@/lib/notifications/notification-store";

const ring = {
  "0%": { transform: [{ rotate: "0deg" }] },
  "20%": { transform: [{ rotate: "14deg" }] },
  "40%": { transform: [{ rotate: "-12deg" }] },
  "60%": { transform: [{ rotate: "8deg" }] },
  "80%": { transform: [{ rotate: "-4deg" }] },
  "100%": { transform: [{ rotate: "0deg" }] },
};

/** Explains what for before the phone or browser asks its own question. */
export function NotificationPrompt() {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const permission = useNotificationPermission((s) => s.permission);
  const { isEnabled, isPromptDismissed, actions } = useNotificationSettings();

  if (permission !== "undetermined" || !isEnabled || isPromptDismissed) {
    return null;
  }
  return (
    <View
      testID="notification-prompt"
      className="mx-4 mb-2 gap-3 rounded-3xl border-2 border-outline bg-card p-4"
    >
      <View className="flex-row items-center gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary-container">
          <Animated.View
            style={{
              transformOrigin: "top",
              animationName: ring,
              animationDuration: ms(900),
              animationDelay: ms(400),
            }}
          >
            <Icon
              as={BellRing}
              size={22}
              className="text-primary-container-foreground"
            />
          </Animated.View>
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-extrabold">
            {t("notifications.prompt.title")}
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {t(
              `notifications.prompt.${Platform.OS === "web" ? "web" : "phone"}`,
            )}
          </Text>
        </View>
      </View>
      <View className="flex-row gap-2">
        <Button
          testID="notification-prompt-allow"
          className="flex-1"
          onPress={() => void askForNotifications()}
        >
          <Text>{t("notifications.prompt.allow")}</Text>
        </Button>
        <Button
          testID="notification-prompt-later"
          variant="outline"
          onPress={actions.dismissPrompt}
        >
          <Text>{t("notifications.prompt.later")}</Text>
        </Button>
      </View>
    </View>
  );
}
