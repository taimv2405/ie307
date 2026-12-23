import { useScrollToTop } from "expo-router";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, type ScrollViewInstance, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Text } from "@/components/ui/text";

import { AccountCard } from "./components/account-card";
import { AppLanguageItem } from "./components/app-language-item";
import { ColorSchemeItem } from "./components/color-scheme-item";
import { SignOutButton } from "./components/sign-out-button";

export function SettingsScreen() {
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-8 pt-4"
      >
        <Text role="heading" className="text-3xl font-extrabold">
          {t("settings.title")}
        </Text>
        <AccountCard />
        <Text role="heading" className="mt-2 text-xl font-extrabold">
          {t("settings.preferences")}
        </Text>
        <View className="rounded-3xl border-2 border-outline bg-card px-5">
          <ColorSchemeItem />
          <View className="h-px bg-border" />
          <AppLanguageItem />
        </View>
        <SignOutButton />
      </ScrollView>
    </ScreenContainer>
  );
}
