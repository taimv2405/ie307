import type { ShadowingScores as Scores } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

const GOOD_SCORE = 75;
const PARTS = ["accuracy", "fluency", "completeness"] as const;

function getScoreClass(score: number) {
  return score >= GOOD_SCORE ? "text-success" : "text-warm";
}

export function ShadowingScores({ scores }: { scores: Scores }) {
  const { t } = useTranslation();

  return (
    <View
      testID="shadowing-scores"
      accessible
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-4 rounded-2xl bg-muted px-4 py-3"
    >
      <View className="items-center">
        <Text
          style={{ fontVariant: ["tabular-nums"] }}
          className={cn(
            "text-4xl font-black leading-10",
            getScoreClass(scores.total),
          )}
        >
          {scores.total}
        </Text>
        <Text className="text-xs font-bold text-muted-foreground">
          {t("review.shadowing.scores.total")}
        </Text>
      </View>
      <View className="flex-1 gap-0.5">
        {PARTS.map((part) => (
          <View key={part} className="flex-row justify-between gap-2">
            <Text className="shrink text-sm font-semibold text-muted-foreground">
              {t(`review.shadowing.scores.${part}`)}
            </Text>
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className={cn(
                "text-sm font-extrabold",
                getScoreClass(scores[part]),
              )}
            >
              {scores[part]}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
