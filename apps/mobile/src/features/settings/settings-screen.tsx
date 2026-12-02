import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

import { ScreenContainer } from "@/components/screen-container";

import { AppLanguageItem } from "./components/app-language-item";
import { ColorSchemeItem } from "./components/color-scheme-item";

export function SettingsScreen() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Screen options={{ title: t("settings.title") }} />
      <ScreenContainer>
        <ScrollView contentContainerClassName="gap-4 p-4">
          <ColorSchemeItem />
          <AppLanguageItem />
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
