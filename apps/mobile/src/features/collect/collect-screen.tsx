import { router, useScrollToTop } from "expo-router";
import { FileText } from "lucide-react-native";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, type ScrollViewInstance, View } from "react-native";
import { toast } from "sonner-native";

import { ScreenContainer } from "@/components/screen-container";
import { TodayGate } from "@/components/today-gate";
import { Text } from "@/components/ui/text";
import { useLearningLanguage } from "@/lib/learning/learning-language";

import { ImportFab } from "./components/import-fab";
import { LinkRow } from "./components/link-row";
import { RecentWords } from "./components/recent-words";
import { WordMeter } from "./components/word-meter";

export function CollectScreen() {
  const { t } = useTranslation();
  const language = useLearningLanguage();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);

  // The import screen lives on another branch for now.
  function showComingSoon() {
    toast(t("common.comingSoon"));
  }

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-28 pt-4"
      >
        <View>
          <Text role="heading" className="text-3xl font-extrabold">
            {t("collect.title")}
          </Text>
          <Text className="text-muted-foreground">
            {t(`learningLanguage.${language}`)}
          </Text>
        </View>
        <TodayGate>
          <WordMeter />
          {language === "en" && (
            <LinkRow
              icon={FileText}
              title={t("collect.readings.title")}
              subtitle={t("collect.readings.subtitle")}
              testID="open-readings"
              onPress={() => router.push("/readings")}
            />
          )}
          <RecentWords />
        </TodayGate>
      </ScrollView>
      <ImportFab onPress={showComingSoon} />
    </ScreenContainer>
  );
}
