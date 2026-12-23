import { useScrollToTop } from "expo-router";
import { useRef } from "react";
import { ScrollView, type ScrollViewInstance } from "react-native";

import { ScreenContainer } from "@/components/screen-container";

import { AccountCard } from "./components/account-card";
import { AppLanguageItem } from "./components/app-language-item";
import { ColorSchemeItem } from "./components/color-scheme-item";

export function SettingsScreen() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView ref={scrollRef} contentContainerClassName="gap-4 p-4">
        <AccountCard />
        <ColorSchemeItem />
        <AppLanguageItem />
      </ScrollView>
    </ScreenContainer>
  );
}
