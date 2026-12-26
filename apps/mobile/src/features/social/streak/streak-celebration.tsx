import type { ChatStreak } from "@ie307/contracts";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, { FadeOutUp } from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { RollingDays, StreakFlame } from "./streak-flame";

const SHOW_MS = 3600;

const drop = {
  from: { opacity: 0, transform: [{ translateY: -36 }, { scale: 0.8 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

/**
 * Drops in when both have written today, while the chat is open. Not on the
 * first day, which already brings a stamp and points.
 */
export function StreakCelebration({ streak }: { streak: ChatStreak }) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const { days, lastDay } = streak;
  const [seenDay, setSeenDay] = useState(lastDay);
  const isNew = days > 1 && lastDay !== seenDay;

  useEffect(() => {
    if (!isNew) return;
    const timer = setTimeout(() => setSeenDay(lastDay), SHOW_MS);
    return () => clearTimeout(timer);
  }, [isNew, lastDay]);

  if (!isNew) return null;
  return (
    <View
      aria-live="polite"
      className="absolute inset-x-0 top-3 z-10 items-center px-4"
      style={{ pointerEvents: "none" }}
    >
      <Animated.View
        exiting={FadeOutUp.duration(260)}
        style={{
          animationName: drop,
          animationDuration: ms(520),
          animationTimingFunction: LUCIAN_SPRING,
          animationFillMode: "both",
        }}
      >
        <View
          testID="streak-celebration"
          accessible
          aria-label={t("social.streak.days", { count: days })}
          className="flex-row items-center gap-3 rounded-full border-2 border-warm bg-warm-container py-2 pl-3 pr-5"
        >
          <StreakFlame size={40} />
          <View className="flex-row items-center gap-1.5">
            <RollingDays
              days={days}
              height={32}
              className="font-black text-warm"
            />
            <Text className="text-base font-extrabold text-warm">
              {t("social.streak.unit", { count: days })}
            </Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}
