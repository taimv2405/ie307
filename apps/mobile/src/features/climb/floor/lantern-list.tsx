import {
  CLIMB_LANTERNS,
  CLIMB_RULES,
  type ClimbFloor,
  type LanternCounts,
} from "@ie307/contracts";
import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text as RNText, View } from "react-native";

import { CARD_FONT_FAMILY } from "@/components/name-card/papers";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { getLanternTask, LANTERN_SIGNS } from "@/lib/climb/lanterns";

type LanternListProps = {
  floor: ClimbFloor;
  /** Null when only what is needed is known. */
  counts: LanternCounts | null;
  hasFont: boolean;
};

export function LanternList({ floor, counts, hasFont }: LanternListProps) {
  const { t } = useTranslation();
  const { lanterns } = CLIMB_RULES[floor];

  return (
    <View className="gap-1">
      {CLIMB_LANTERNS.map((lantern) => {
        const task = getLanternTask(floor, lantern);
        const need = lanterns[lantern];
        const have = Math.min(need, counts?.[lantern] ?? 0);
        const isLit = counts !== null && have === need;
        const count = t("climb.floor.count", { have, need });
        const label = `${t(`climb.lanterns.${task}`)}: ${t(`climb.needs.${task}`, { count: need })}`;
        return (
          <View
            key={lantern}
            testID={`lantern-${lantern}`}
            accessible
            aria-label={
              counts === null
                ? label
                : `${label}, ${isLit ? t("climb.floor.lit") : count}`
            }
            className="min-h-14 flex-row items-center gap-3.5"
          >
            <View
              className={
                isLit
                  ? "h-11 w-11 items-center justify-center rounded-2xl bg-[#ffdf96]"
                  : "h-11 w-11 items-center justify-center rounded-2xl bg-muted"
              }
            >
              <RNText
                allowFontScaling={false}
                className={isLit ? "text-[#8a1f10]" : "text-muted-foreground"}
                style={{
                  fontFamily: hasFont ? CARD_FONT_FAMILY.brush : undefined,
                  fontSize: 24,
                  lineHeight: 32,
                }}
              >
                {LANTERN_SIGNS[lantern]}
              </RNText>
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-base font-extrabold leading-5">
                {t(`climb.lanterns.${task}`)}
              </Text>
              <Text className="text-sm font-semibold leading-5 text-muted-foreground">
                {t(`climb.needs.${task}`, { count: need })}
              </Text>
            </View>
            {isLit ? (
              <View className="h-7 w-7 items-center justify-center rounded-full bg-success">
                <Icon
                  as={Check}
                  size={16}
                  strokeWidth={3.4}
                  className="text-card"
                />
              </View>
            ) : (
              counts !== null && (
                <Text
                  className="text-base font-extrabold text-primary"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {count}
                </Text>
              )
            )}
          </View>
        );
      })}
    </View>
  );
}
