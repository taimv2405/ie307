import { router } from "expo-router";
import { FileText, Layers } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

import { ScreenContainer } from "@/components/screen-container";

import { DueReviewCard } from "./components/due-review-card";
import { ImportFab } from "./components/import-fab";
import { LinkRow } from "./components/link-row";
import { useCollectStats } from "./use-collect-stats";

export function CollectScreen() {
  const { t } = useTranslation();
  const { dueCount, totalCards, readingCount } = useCollectStats();

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView contentContainerClassName="w-full max-w-xl gap-5 self-center p-6 pb-28">
        <DueReviewCard dueCount={dueCount} />
        <LinkRow
          icon={Layers}
          title={t("collect.manageCards.title")}
          subtitle={t("collect.manageCards.count", { count: totalCards })}
        />
        <LinkRow
          icon={FileText}
          title={t("collect.readings.title")}
          subtitle={t("collect.readings.count", { count: readingCount })}
          onPress={() => router.push("/readings")}
        />
      </ScrollView>
      <ImportFab />
    </ScreenContainer>
  );
}
