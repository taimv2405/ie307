// Lucian UX/UI Prompt #023 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#023

import { Bell, BellOff } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Linking, Platform, Pressable, View } from "react-native";

import { AppSwitch } from "@/components/app-switch";
import { Text } from "@/components/ui/text";
import {
  askForNotifications,
  useNotificationPermission,
  useNotificationSettings,
} from "@/lib/notifications/notification-store";
import { cn } from "@/lib/utils";

import { NotificationKinds } from "./notification-kinds";
import { SettingsIcon } from "./settings-icon";

/** Turns every notification of the app on or off for this device. */
export function NotificationRow() {
  const { t } = useTranslation();
  const isEnabled = useNotificationSettings((s) => s.isEnabled);
  const { setEnabled } = useNotificationSettings((s) => s.actions);
  const permission = useNotificationPermission((s) => s.permission);

  const isWeb = Platform.OS === "web";
  // What still keeps notifications inside the open app, and how to change it.
  const fix = !isEnabled
    ? null
    : permission === "undetermined"
      ? {
          text: t(`notifications.settings.ask.${isWeb ? "web" : "phone"}`),
          run: () => void askForNotifications(),
        }
      : permission === "denied"
        ? {
            text: t(
              `notifications.settings.blocked.${isWeb ? "web" : "phone"}`,
            ),
            run: isWeb ? undefined : () => void Linking.openSettings(),
          }
        : null;

  function change(next: boolean) {
    setEnabled(next);
    if (next && permission === "undetermined") void askForNotifications();
  }

  return (
    <View className="py-4">
      <View className="flex-row items-center justify-between gap-3">
        <SettingsIcon icon={isEnabled ? Bell : BellOff} />
        <View className="min-w-0 flex-1">
          <Text className="font-bold">{t("notifications.settings.title")}</Text>
          <Text className="text-xs text-muted-foreground">
            {t(`notifications.settings.${isEnabled ? "on" : "off"}`)}
          </Text>
        </View>
        <AppSwitch
          testID="notifications-switch"
          label={t("notifications.settings.title")}
          checked={isEnabled}
          onChange={change}
        />
      </View>
      {fix && (
        <Pressable
          role={fix.run ? "button" : undefined}
          testID="notifications-fix"
          disabled={!fix.run}
          onPress={fix.run}
          className="ml-12 mt-2 rounded-xl bg-muted px-3 py-2 active:opacity-75"
        >
          <Text
            className={cn(
              "text-xs font-bold",
              fix.run ? "text-primary" : "text-muted-foreground",
            )}
          >
            {fix.text}
          </Text>
        </Pressable>
      )}
      <NotificationKinds isOpen={isEnabled} />
    </View>
  );
}
