// Motion from Lucian UX/UI Prompt #379 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#379

import { router } from "expo-router";
import { ArrowRight, Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Illustration } from "@/components/illustration";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useDueCards, useLearningCards, useStreak } from "@/lib/learning";
import { useMotionMs } from "@/lib/motion";
import { useTodayKey } from "@/lib/today/dates";
import { cn } from "@/lib/utils";

import { useWhileFocused } from "../use-while-focused";

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

const FLARE = cubicBezier(0.3, 1.5, 0.5, 1);
const HOP = cubicBezier(0.3, 1.8, 0.5, 1);

const DIGIT_HEIGHT = 44;

/** Reviewing is what keeps the streak alive, so both share one card. */
export function DailyReviewCard() {
  const { t } = useTranslation();
  const dueCount = useDueCards().length;
  const hasCards = useLearningCards().length > 0;
  const streak = useStreak();
  const reviewedToday = useWhileFocused(streak.reviewedToday);
  const { pastDays } = streak;
  const days = pastDays + (reviewedToday ? 1 : 0);
  const todayIndex = (new Date(`${useTodayKey()}T00:00`).getDay() + 6) % 7;
  const hint = getHint();

  function getHint() {
    if (reviewedToday) return t("today.streak.doneToday");
    return t(days > 0 ? "today.streak.keepGoing" : "today.streak.start");
  }

  return (
    <View className="gap-4 rounded-3xl border-2 border-outline bg-card p-5">
      <View
        accessible
        aria-label={`${t("today.streak.title", { count: days })}. ${hint}`}
        testID="streak"
        className="flex-row items-center gap-3"
      >
        <Flame burning={reviewedToday} />
        <View className="flex-1">
          <View className="flex-row items-center gap-1.5">
            <RollingDays from={pastDays} rolled={reviewedToday} />
            <Text className="shrink text-lg font-extrabold">
              {t("today.streak.unit", { count: days })}
            </Text>
          </View>
          <Text className="text-sm text-muted-foreground">{hint}</Text>
        </View>
      </View>
      <View
        className="flex-row justify-between"
        aria-hidden
        importantForAccessibility="no-hide-descendants"
      >
        {WEEKDAYS.map((weekday, index) => {
          const daysAgo = todayIndex - index;
          const isToday = daysAgo === 0;
          return (
            <View key={weekday} className="items-center gap-1.5">
              <Text
                className={cn(
                  "text-xs font-bold",
                  isToday ? "text-primary" : "text-muted-foreground",
                )}
                maxFontSizeMultiplier={1.3}
              >
                {t(`today.streak.weekdays.${weekday}`)}
              </Text>
              <DayDot
                isToday={isToday}
                done={
                  isToday ? reviewedToday : daysAgo > 0 && daysAgo <= pastDays
                }
              />
            </View>
          );
        })}
      </View>
      {!hasCards && (
        <Text testID="review-none" className="text-muted-foreground">
          {t("today.review.none")}
        </Text>
      )}
      {dueCount > 0 && (
        <Button
          testID="start-review"
          className="h-auto min-h-13"
          onPress={() => router.push("/review")}
        >
          <Text className="text-lg font-extrabold">
            {t("today.review.start", { count: dueCount })}
          </Text>
          <Icon as={ArrowRight} size={20} className="text-primary-foreground" />
        </Button>
      )}
      {hasCards && dueCount === 0 && (
        <View
          testID="review-done"
          className="flex-row items-center gap-3 rounded-2xl bg-success-container px-4 py-3"
        >
          <Icon as={Check} size={20} strokeWidth={3} className="text-success" />
          <Text className="flex-1 font-bold text-success">
            {t("today.review.done")}
          </Text>
        </View>
      )}
    </View>
  );
}

function Flame({ burning }: { burning: boolean }) {
  const ms = useMotionMs();

  return (
    <Animated.View
      style={{
        transform: [{ scale: burning ? 1.12 : 0.92 }],
        transformOrigin: "50% 96%",
        transitionProperty: "transform",
        transitionDuration: ms(600),
        transitionDelay: ms(250),
        transitionTimingFunction: FLARE,
      }}
    >
      <Illustration name="fire" size={56} />
    </Animated.View>
  );
}

/** Rolls up by one, like a counter wheel, once today counts. */
function RollingDays({ from, rolled }: { from: number; rolled: boolean }) {
  const ms = useMotionMs();

  return (
    <View className="overflow-hidden" style={{ height: DIGIT_HEIGHT }}>
      <Animated.View
        style={{
          transform: [{ translateY: rolled ? -DIGIT_HEIGHT : 0 }],
          transitionProperty: "transform",
          transitionDuration: ms(500),
          transitionDelay: ms(250),
          transitionTimingFunction: FLARE,
        }}
      >
        {[from, from + 1].map((days) => (
          <Text
            key={days}
            allowFontScaling={false}
            className="text-4xl font-extrabold text-primary"
            style={{ height: DIGIT_HEIGHT, lineHeight: DIGIT_HEIGHT }}
          >
            {days}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

function DayDot({ done, isToday }: { done: boolean; isToday: boolean }) {
  const ms = useMotionMs();

  return (
    <View
      className={cn(
        "h-9 w-9 rounded-full",
        isToday ? "border-2 border-primary bg-card" : "bg-muted",
      )}
    >
      <Animated.View
        style={{
          position: "absolute",
          inset: isToday ? -2 : 0,
          opacity: done ? 1 : 0,
          transform: [{ scale: done ? 1 : 0.3 }],
          transitionProperty: ["transform", "opacity"],
          transitionDuration: [ms(450), ms(150)],
          transitionDelay: ms(250),
          transitionTimingFunction: HOP,
        }}
      >
        <View className="flex-1 items-center justify-center rounded-full bg-primary">
          <Icon
            as={Check}
            size={18}
            strokeWidth={3}
            className="text-primary-foreground"
          />
        </View>
      </Animated.View>
    </View>
  );
}
