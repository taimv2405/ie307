// Lucian UX/UI Prompt #283 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#283

import {
  JLPT_LEVELS,
  type MatchCondition,
  type MatchFilters,
  type MatchOffer,
} from "@ie307/contracts";
import { TriangleAlert } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useMotionMs } from "@/lib/motion";

import { useFilterLabels } from "../use-filter-labels";
import { CONDITION_ICONS } from "./match-filter-chips";

const SLIDE = cubicBezier(0.3, 1.3, 0.5, 1);
const slideIn = {
  from: { opacity: 0, transform: [{ translateY: 24 }, { scale: 0.95 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

type MatchOfferCardProps = {
  offer: MatchOffer;
  /** What the learner asked for. */
  filters: MatchFilters;
};

/** Says in what way this partner is not what the learner asked for. */
export function MatchOfferCard({ offer, filters }: MatchOfferCardProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const { getValue } = useFilterLabels();
  const { partner, missed, confirmed } = offer;

  function describe(condition: MatchCondition) {
    const wanted = getValue(filters, condition);
    if (condition !== "levels") {
      return t(`social.match.offer.missed.${condition}`, { wanted });
    }
    const level = JLPT_LEVELS.indexOf(partner.level);
    const picked = filters.levels.map((id) => JLPT_LEVELS.indexOf(id));
    const key =
      level < Math.min(...picked)
        ? "levelLower"
        : level > Math.max(...picked)
          ? "levelHigher"
          : "levelOther";
    return t(`social.match.offer.missed.${key}`, {
      level: partner.level,
      wanted,
    });
  }

  return (
    <Animated.View
      key={partner.id}
      style={{
        animationName: slideIn,
        animationDuration: ms(400),
        animationTimingFunction: SLIDE,
        animationFillMode: "both",
      }}
    >
      <View
        testID="match-offer"
        accessibilityLiveRegion="polite"
        className="gap-2.5 rounded-3xl border-2 border-warm/30 bg-warm-container p-4"
      >
        <View className="flex-row items-center gap-2">
          <Icon
            as={TriangleAlert}
            size={18}
            strokeWidth={2.5}
            className="text-warm"
          />
          <Text className="flex-1 font-extrabold text-warm">
            {t("social.match.offer.title")}
          </Text>
        </View>
        {missed.map((condition) => (
          <View key={condition} className="flex-row items-center gap-2.5">
            <View className="h-7 w-7 items-center justify-center rounded-lg bg-card">
              <Icon
                as={CONDITION_ICONS[condition]}
                size={15}
                className="text-warm"
              />
            </View>
            <Text
              testID={`match-offer-missed-${condition}`}
              className="flex-1 text-[13px] font-bold text-foreground"
            >
              {describe(condition)}
            </Text>
          </View>
        ))}
        <Text className="text-[13px] font-semibold text-muted-foreground">
          {confirmed
            ? t("social.match.offer.sentHint")
            : t("social.match.offer.hint")}
        </Text>
      </View>
    </Animated.View>
  );
}
