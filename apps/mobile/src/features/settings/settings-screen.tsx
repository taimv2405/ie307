import { useScrollToTop } from "expo-router";
import { ChevronRight, KeyRound } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { AccountCard } from "./components/account-card";
import { AppThemeRow } from "./components/app-theme-row";
import { ChangePasswordDialog } from "./components/change-password-dialog";
import { LearningCard } from "./components/learning-card";
import { NotificationRow } from "./components/notification-row";
import { SignOutButton } from "./components/sign-out-button";
import { SwitchAccountButton } from "./components/switch-account-button";

export function SettingsScreen() {
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [changingPassword, setChangingPassword] = useState(false);
  useScrollToTop(scrollRef);

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-12 pt-4"
      >
        <Text role="heading" className="text-3xl font-extrabold">
          {t("settings.title")}
        </Text>

        <AccountCard />

        <Text role="heading" className="mt-2 text-xl font-extrabold">
          {t("settings.learning.sectionTitle")}
        </Text>
        <LearningCard />

        <Text role="heading" className="mt-2 text-xl font-extrabold">
          {t("settings.preferences")}
        </Text>
        <View className="rounded-3xl border-2 border-outline bg-card px-5">
          <NotificationRow />
          <View className="h-px bg-border" />
          <AppThemeRow />
          <View className="h-px bg-border" />
          <Pressable
            role="button"
            testID="open-reset-password"
            onPress={() => setChangingPassword(true)}
            className="flex-row items-center justify-between gap-3 py-4 active:opacity-75"
          >
            <View className="min-w-0 flex-1 flex-row items-center gap-3">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
                <Icon
                  as={KeyRound}
                  size={18}
                  className="text-primary-container-foreground"
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-bold">
                  {t("settings.password.title")}
                </Text>
                <Text
                  className="text-xs text-muted-foreground"
                  numberOfLines={1}
                >
                  {t("settings.password.subtitle")}
                </Text>
              </View>
            </View>
            <Icon
              as={ChevronRight}
              size={18}
              className="text-muted-foreground"
            />
          </Pressable>
        </View>

        <SwitchAccountButton />
        <SignOutButton />
      </ScrollView>

      {changingPassword && (
        <ChangePasswordDialog onClose={() => setChangingPassword(false)} />
      )}
    </ScreenContainer>
  );
}
