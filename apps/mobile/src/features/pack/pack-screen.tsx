import { router, Stack, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ScreenContainer } from "@/components/screen-container";
import { TodayGate } from "@/components/today-gate";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import {
  useActivities,
  useActivityPack,
  useRemoveTodayPlan,
  useToggleUsedPhrase,
  useUsedPhraseIds,
} from "@/lib/activities";
import {
  type AnyActivityId,
  anyActivityIdSchema,
} from "@/lib/activities/types";
import { useToday } from "@/lib/today";

import { PackHeader } from "./components/pack-header";
import { PhraseCard } from "./components/phrase-card";

export function PackScreen() {
  const { activity } = useLocalSearchParams<{ activity: string }>();
  const { getTitle } = useActivities();
  const activityId = anyActivityIdSchema.safeParse(activity).data;

  if (!activityId) {
    return (
      <ScreenContainer>
        <Stack.Title>{""}</Stack.Title>
        <PackNotFound />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Stack.Title>{getTitle(activityId)}</Stack.Title>
      <TodayGate>
        <ActivityPack activityId={activityId} />
      </TodayGate>
    </ScreenContainer>
  );
}

function PackNotFound() {
  const { t } = useTranslation();
  return (
    <EmptyState
      title={t("pack.notFound.title")}
      body={t("pack.notFound.body")}
      illustration="whale"
    />
  );
}

function goHome() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/(tabs)");
  }
}

function ActivityPack({ activityId }: { activityId: AnyActivityId }) {
  const { t } = useTranslation();
  const { phrases, isPlanned } = useActivityPack(activityId);
  const { cards } = useToday();
  const usedPhraseIds = useUsedPhraseIds();
  const toggleUsed = useToggleUsedPhrase();
  const removeTodayPlan = useRemoveTodayPlan();
  const pronounce = usePronunciation();

  if (phrases.length === 0) {
    return <PackNotFound />;
  }

  return (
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
          status={
            cards.find((card) => card.phraseId === phrase.id)?.status ?? "new"
          }
          isUsed={usedPhraseIds.includes(phrase.id)}
          onPlay={() => void pronounce(phrase.text)}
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
  );
}
