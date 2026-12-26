import { Stack, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Text } from "@/components/ui/text";
import { type AppLanguage, toAppLanguage } from "@/lib/i18n";

import { EN } from "./content/en";
import type { LegalDocument, LegalText } from "./content/types";
import { VI } from "./content/vi";

const TEXTS: Record<AppLanguage, Record<LegalDocument, LegalText>> = {
  en: EN,
  vi: VI,
};

/** The terms or the privacy policy; also open to people without an account. */
export function LegalScreen() {
  const { i18n } = useTranslation();
  const { colorScheme } = useColorScheme();
  const params = useLocalSearchParams<{ document: string }>();
  const document: LegalDocument =
    params.document === "privacy" ? "privacy" : "terms";
  const { title, updated, intro, sections } =
    TEXTS[toAppLanguage(i18n.resolvedLanguage)][document];

  return (
    <ScreenContainer>
      <Stack.Title>{title}</Stack.Title>
      {/* Signed out, the rest of the app is always light. */}
      <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
      <ScrollView
        testID={`legal-${document}`}
        contentContainerClassName="w-full max-w-xl gap-6 self-center px-5 pb-12 pt-2"
      >
        <View className="gap-2">
          <Text className="text-xs font-semibold text-muted-foreground">
            {updated}
          </Text>
          <Text className="text-base leading-6">{intro}</Text>
        </View>
        {sections.map((section) => (
          <View key={section.title} className="gap-2.5">
            <Text role="heading" className="text-lg font-extrabold">
              {section.title}
            </Text>
            {section.points.map((point) => (
              <View key={point} className="flex-row gap-2.5">
                <View className="mt-[9px] h-1.5 w-1.5 rounded-full bg-primary" />
                <Text className="flex-1 text-[15px] leading-6">{point}</Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}
