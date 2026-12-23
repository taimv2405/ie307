import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useActivities,
  useFollowUp,
  useToggleUsedPhrase,
  useUsedPhraseIds,
} from "@/lib/activities";
import { cn } from "@/lib/utils";

/** Asks about the last planned day in one tap per phrase, and never insists. */
export function FollowUpCard() {
  const { t } = useTranslation();
  const followUp = useFollowUp();
  const { getTitle } = useActivities();
  const usedPhraseIds = useUsedPhraseIds();
  const toggleUsed = useToggleUsedPhrase();

  if (!followUp) {
    return null;
  }

  const day = t(
    followUp.isYesterday ? "followUp.yesterday" : "followUp.lastTime",
  );
  const activities = followUp.activityIds.map(getTitle).join(", ");

  return (
    <View
      testID="follow-up"
      className="gap-4 rounded-3xl border-2 border-outline bg-card p-5"
    >
      <View className="gap-1">
        <Text className="text-sm font-bold text-muted-foreground">
          {day} · {activities}
        </Text>
        <Text role="heading" className="text-xl font-extrabold">
          {t("followUp.title")}
        </Text>
        <Text className="text-sm text-muted-foreground">
          {t("followUp.hint")}
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {followUp.phrases.map((phrase) => {
          const used = usedPhraseIds.includes(phrase.id);
          return (
            <Pressable
              key={phrase.id}
              role="checkbox"
              aria-checked={used}
              testID={`follow-up-${phrase.id}`}
              className={cn(
                "min-h-12 flex-row items-center gap-1.5 rounded-full border-2 px-4 py-2 active:opacity-70",
                used
                  ? "border-success-container bg-success-container"
                  : "border-outline bg-card",
              )}
              onPress={() => toggleUsed(phrase.id)}
            >
              {used && (
                <Icon
                  as={Check}
                  size={18}
                  strokeWidth={3}
                  className="text-success"
                />
              )}
              <Text className={cn("shrink font-bold", used && "text-success")}>
                {phrase.text}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Button
        className="h-auto min-h-13"
        testID="follow-up-done"
        onPress={followUp.close}
      >
        <Text className="font-extrabold">{t("followUp.done")}</Text>
      </Button>
    </View>
  );
}
