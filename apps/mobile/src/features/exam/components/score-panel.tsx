import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { PASS_THRESHOLD_PERCENT } from "@/lib/exam/exam-store";

import { OutcomeBadge } from "./outcome-badge";

type ScorePanelProps = {
  /** The highest score in percent, or null before the first attempt. */
  best: number | null;
  stats: { label: string; value: number }[];
};

/** The best score against the pass mark, above the numbers of the level. */
export function ScorePanel({ best, stats }: ScorePanelProps) {
  const { t } = useTranslation();
  return (
    <View
      testID="exam-score-panel"
      className="gap-4 rounded-[28px] border-b-4 border-primary-edge bg-primary p-5"
    >
      <View>
        <Text className="font-bold text-primary-foreground">
          {t("exam.stats.best")}
        </Text>
        {best === null ? (
          <Text className="mt-1 text-3xl font-black text-primary-foreground">
            {t("exam.stats.noScore")}
          </Text>
        ) : (
          <View className="flex-row items-end justify-between gap-3">
            <Text
              maxFontSizeMultiplier={1.3}
              className="text-6xl font-black leading-[68px] text-primary-foreground"
            >
              {best}
              <Text className="text-3xl font-black text-primary-foreground">
                %
              </Text>
            </Text>
            <View className="mb-3">
              <OutcomeBadge passed={best >= PASS_THRESHOLD_PERCENT} />
            </View>
          </View>
        )}
      </View>

      <View className="gap-2">
        <View className="h-3 justify-center rounded-full bg-primary-edge">
          <View
            className="h-full rounded-full bg-primary-foreground"
            style={{ width: `${best ?? 0}%` }}
          />
          <View
            className="absolute -bottom-1 -top-1 w-1 rounded-full bg-warm-container dark:bg-warm"
            style={{ left: `${PASS_THRESHOLD_PERCENT}%` }}
          />
        </View>
        <Text className="text-sm font-bold text-primary-foreground">
          {t("exam.mock.passRule", { percent: PASS_THRESHOLD_PERCENT })}
        </Text>
      </View>

      <View className="flex-row border-t-2 border-primary-edge pt-4">
        {stats.map(({ label, value }) => (
          <View key={label} className="flex-1 items-center">
            <Text className="text-xl font-black text-primary-foreground">
              {value}
            </Text>
            <Text className="text-center text-xs font-bold text-primary-foreground">
              {label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
