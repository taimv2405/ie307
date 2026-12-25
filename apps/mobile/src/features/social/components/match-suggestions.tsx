// Lucian UX/UI Prompt #092 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#092

import {
  clearMatchCondition,
  MATCH_CONDITIONS,
  type MatchFilters,
  type MatchPreviewResponse,
  NO_MATCH_FILTERS,
} from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useFilterLabels } from "../use-filter-labels";

const POP = cubicBezier(0.3, 1.4, 0.5, 1);
const popIn = {
  from: { opacity: 0, transform: [{ scale: 0.8 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};

/** They have to stay on one line on small phones. */
const MAX_SUGGESTIONS = 2;

const CHIP = cn(
  "h-9 flex-row items-center gap-1.5 rounded-full border-2 border-outline bg-background px-3 active:opacity-75",
  Platform.select({
    web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
  }),
);

type MatchSuggestionsProps = {
  filters: MatchFilters;
  fitCountWithout: MatchPreviewResponse["fitCountWithout"];
  disabled: boolean;
  onApply: (filters: MatchFilters) => void;
};

/** When nobody fits: which condition to drop, and how many that would find. */
export function MatchSuggestions({
  filters,
  fitCountWithout,
  disabled,
  onApply,
}: MatchSuggestionsProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const { getValue } = useFilterLabels();

  const helpful = MATCH_CONDITIONS.map((condition) => ({
    condition,
    count: fitCountWithout[condition] ?? 0,
  }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_SUGGESTIONS);

  if (helpful.length === 0) {
    return (
      <Pressable
        role="button"
        testID="match-drop-all"
        hitSlop={6}
        disabled={disabled}
        onPress={() => onApply(NO_MATCH_FILTERS)}
        className={CHIP}
      >
        <Text className="text-[13px] font-extrabold text-primary">
          {t("social.match.filters.clearAll")}
        </Text>
      </Pressable>
    );
  }

  return (
    <View className="flex-row flex-wrap justify-center gap-2">
      {helpful.map(({ condition, count }, index) => {
        const name = getValue(filters, condition);
        return (
          <Animated.View
            key={condition}
            style={{
              animationName: popIn,
              animationDuration: ms(300),
              animationDelay: ms(70 * index),
              animationTimingFunction: POP,
              animationFillMode: "both",
            }}
          >
            <Pressable
              role="button"
              testID={`match-drop-${condition}`}
              aria-label={t("social.match.filters.drop", { name, count })}
              hitSlop={6}
              disabled={disabled}
              onPress={() => onApply(clearMatchCondition(filters, condition))}
              className={CHIP}
            >
              <Text className="text-[13px] font-bold text-muted-foreground line-through">
                {name}
              </Text>
              <Text className="text-[13px] font-extrabold text-primary">
                {t("social.match.filters.fit", { count })}
              </Text>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}
