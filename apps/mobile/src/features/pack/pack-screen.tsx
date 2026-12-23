import { router, Stack, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { toast } from "sonner-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import {
  useActivityPack,
  useRemoveTodayPlan,
  useToggleUsedPhrase,
  useUsedPhraseIds,
} from "@/lib/activities";
import { ACTIVITY_IDS, type ActivityId } from "@/lib/activities/types";

import { PackHeader } from "./components/pack-header";
import { PhraseCard } from "./components/phrase-card";

export function PackScreen() {
  const { t } = useTranslation();
  const { activity } = useLocalSearchParams<{ activity: string }>();
  const activityId = ACTIVITY_IDS.find((id) => id === activity);

  if (!activityId) {
    return (
      <ScreenContainer>
        <Stack.Title>{""}</Stack.Title>
        <EmptyState
          title={t("pack.notFound.title")}
          body={t("pack.notFound.body")}
          illustration="whale"
        />
      </ScreenContainer>
    );
  }

  return <ActivityPack activityId={activityId} />;
}

function goHome() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/");
  }
}

function ActivityPack({ activityId }: { activityId: ActivityId }) {
  const { t } = useTranslation();
  const { phrases, collectedHeadwords, isPlanned } =
    useActivityPack(activityId);
  const usedPhraseIds = useUsedPhraseIds();
  const toggleUsed = useToggleUsedPhrase();
  const removeTodayPlan = useRemoveTodayPlan();

  return (
    <ScreenContainer>
      <Stack.Title>{t(`activities.${activityId}`)}</Stack.Title>
      <ScrollView contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-6 pt-2">
        <PackHeader
          activityId={activityId}
          used={phrases.filter(({ id }) => usedPhraseIds.includes(id)).length}
          total={phrases.length}
        />
        {phrases.map((phrase) => (
          <PhraseCard
            key={phrase.id}
            phrase={phrase}
            isCollected={collectedHeadwords.has(phrase.text)}
            isUsed={usedPhraseIds.includes(phrase.id)}
            onPlay={() => toast(t("common.comingSoon"))}
            onToggleUsed={() => toggleUsed(phrase.id)}
          />
        ))}
        <Button size="lg" testID="pack-ready" onPress={goHome}>
          <Text className="text-lg font-extrabold">{t("pack.ready")}</Text>
        </Button>
        {isPlanned && (
          <Button
            variant="ghost"
            className="h-auto min-h-12"
            testID="pack-remove"
            onPress={() => {
              removeTodayPlan(activityId);
              goHome();
            }}
          >
            <Text className="font-bold text-muted-foreground">
              {t("pack.remove")}
            </Text>
          </Button>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
