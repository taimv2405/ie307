import { router } from "expo-router";
import { Check, Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Illustration } from "@/components/illustration";
import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useStartPlan,
  useTodayPlans,
  useUsedPhraseIds,
} from "@/lib/activities";
import type { ActivityPhrase, AnyActivityId } from "@/lib/activities/types";
import { useLearningLanguage } from "@/lib/learning/learning-language";

import { ActivityPicker } from "./activity-picker";
import { PlanRow } from "./plan-row";

function openPack(activity: AnyActivityId) {
  router.push({ pathname: "/pack/[activity]", params: { activity } });
}

export function TodayCard() {
  const { t } = useTranslation();
  const language = useLearningLanguage();
  const plans = useTodayPlans();
  const usedPhraseIds = useUsedPhraseIds();
  const usedCount = usedPhraseIds.length;
  const startPlan = useStartPlan();
  const [isAdding, setIsAdding] = useState(false);
  const showPicker = plans.length === 0 || isAdding;

  function handlePick(activityId: AnyActivityId, phrases?: ActivityPhrase[]) {
    if (!startPlan(activityId, phrases)) {
      showErrorToast(t("sync.error.title"), t("sync.error.body"));
      return;
    }
    setIsAdding(false);
    openPack(activityId);
  }

  return (
    <View className="gap-4 rounded-3xl bg-primary-container py-5">
      <View className="flex-row items-center gap-3 px-5">
        <View className="flex-1 gap-1">
          <Text
            role="heading"
            className="text-2xl font-extrabold text-primary-container-foreground"
          >
            {t("today.title")}
          </Text>
          <Text className="text-primary-container-foreground">
            {t("today.subtitle")}
          </Text>
        </View>
        <Illustration name="whale" size={88} />
      </View>
      {usedCount > 0 && (
        <View className="mx-5 flex-row items-center gap-1.5 self-start rounded-full bg-success-container px-3 py-1.5">
          <Icon as={Check} size={16} strokeWidth={3} className="text-success" />
          <Text className="shrink text-sm font-bold text-success">
            {t("today.usedCount", { count: usedCount })}
          </Text>
        </View>
      )}
      {plans.length > 0 && (
        <View className="gap-2 px-5">
          {plans.map((plan) => (
            <PlanRow
              key={plan.activityId}
              activityId={plan.activityId}
              used={
                plan.phraseIds.filter((id) => usedPhraseIds.includes(id)).length
              }
              total={plan.phraseIds.length}
              onPress={() => openPack(plan.activityId)}
            />
          ))}
        </View>
      )}
      {showPicker ? (
        // Phrases still being written belong to the language they were asked in.
        <ActivityPicker key={language} onPick={handlePick} />
      ) : (
        <Pressable
          role="button"
          testID="today-add"
          className="mx-5 min-h-12 flex-row items-center justify-center gap-2 active:opacity-70"
          onPress={() => setIsAdding(true)}
        >
          <Icon
            as={Plus}
            size={20}
            strokeWidth={3}
            className="text-primary-container-foreground"
          />
          <Text className="font-extrabold text-primary-container-foreground">
            {t("today.addAnother")}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
