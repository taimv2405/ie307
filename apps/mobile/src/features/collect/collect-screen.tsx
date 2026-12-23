import { router } from "expo-router";
import { FileText, Layers } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { toast } from "sonner-native";

import { ScreenContainer } from "@/components/screen-container";

import { CollectHeader } from "./components/collect-header";
import { DueReviewCard } from "./components/due-review-card";
import { FollowUpCard } from "./components/follow-up-card";
import { ImportFab } from "./components/import-fab";
import { LanguageSwitch } from "./components/language-switch";
import { LinkRow } from "./components/link-row";
import { RecentWords } from "./components/recent-words";
import { StreakCard } from "./components/streak-card";
import { TodayCard } from "./components/today-card";
import { useCollectStats } from "./use-collect-stats";

export function CollectScreen() {
  const { t } = useTranslation();
  const { dueCount, totalCards, readingCount } = useCollectStats();

  // The import screen lives on another branch for now.
  function showComingSoon() {
    toast(t("common.comingSoon"));
  }

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-28 pt-4"
      >
        <CollectHeader />
        <LanguageSwitch />
        <FollowUpCard />
        <TodayCard />
        <DueReviewCard
          dueCount={dueCount}
          onReview={() => router.push("/review")}
        />
        <StreakCard />
        <LinkRow
          icon={Layers}
          title={t("collect.manageCards.title")}
          subtitle={t("collect.manageCards.count", { count: totalCards })}
          testID="open-cards"
          onPress={() => router.push("/cards")}
        />
        <LinkRow
          icon={FileText}
          title={t("collect.readings.title")}
          subtitle={t("collect.readings.count", { count: readingCount })}
          onPress={() => router.push("/readings")}
        />
        <RecentWords />
      </ScrollView>
      <ImportFab onPress={showComingSoon} />
    </ScreenContainer>
  );
}
