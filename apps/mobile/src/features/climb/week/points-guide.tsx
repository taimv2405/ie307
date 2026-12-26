import {
  CLIMB_POINTS,
  type ClimbSource,
  MAX_GAMES_WITH_ONE,
  MAX_TALKS_PER_DAY,
} from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

const SOURCES: readonly ClimbSource[] = ["win", "draw", "loss", "talk", "exam"];

/** What gives points, and how often. */
export function PointsGuide() {
  const { t } = useTranslation();
  const limits: Partial<Record<ClimbSource, string>> = {
    win: t("climb.week.limits.game", { max: MAX_GAMES_WITH_ONE }),
    talk: t("climb.week.limits.talk", { max: MAX_TALKS_PER_DAY }),
    exam: t("climb.week.limits.exam"),
  };

  return (
    <View className="gap-1 rounded-[26px] border-2 border-outline bg-card px-4 py-4">
      <Text role="heading" className="mb-1 text-base font-extrabold">
        {t("climb.week.rules")}
      </Text>
      {SOURCES.map((source) => (
        <View key={source} className="flex-row items-center gap-3 py-1.5">
          <View className="min-w-0 flex-1">
            <Text className="text-[15px] font-bold leading-5">
              {t(`climb.week.rule.${source}`)}
            </Text>
            {limits[source] && (
              <Text className="text-[13px] font-semibold leading-[18px] text-muted-foreground">
                {limits[source]}
              </Text>
            )}
          </View>
          <Text
            className="text-base font-black text-primary"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            +{CLIMB_POINTS[source]}
          </Text>
        </View>
      ))}
      <Text className="mt-1 text-[13px] font-semibold leading-[18px] text-muted-foreground">
        {t("climb.week.reset")}
      </Text>
    </View>
  );
}
