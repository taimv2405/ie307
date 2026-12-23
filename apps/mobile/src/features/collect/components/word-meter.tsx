// Lucian UX/UI Prompt #472 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#472

import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useLearningCards } from "@/lib/learning";
import type { CardStatus } from "@/lib/learning/types";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const GROW = cubicBezier(0.22, 0.9, 0.24, 1);
const SWELL = cubicBezier(0.34, 1.8, 0.5, 1);

const BAR_HEIGHT = 12;
const SWOLLEN_HEIGHT = 22;

/** Left to right, so the bar fills up as words are learned. */
const SEGMENTS: { status: CardStatus; color: string }[] = [
  { status: "known", color: "bg-[#14A895] dark:bg-[#5FE0C8]" },
  { status: "learning", color: "bg-[#F08A24] dark:bg-[#FFB057]" },
  { status: "new", color: "bg-primary" },
];

/** How far along the collected words are; each status opens its own list. */
export function WordMeter() {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const cards = useLearningCards();
  const [grown, setGrown] = useState(false);
  const [held, setHeld] = useState<CardStatus | null>(null);

  const segments = SEGMENTS.map((segment) => ({
    ...segment,
    count: cards.filter((card) => card.status === segment.status).length,
  }));
  const filled = segments.filter(({ count }) => count > 0);
  const title = t("collect.manageCards.title");
  const total = t("collect.manageCards.count", { count: cards.length });

  return (
    <View className="rounded-3xl border-2 border-outline bg-card pb-2 pt-1">
      <Pressable
        role="button"
        aria-label={`${title}, ${total}`}
        testID="open-cards"
        className="min-h-14 flex-row items-center gap-2 px-5 active:opacity-70"
        onPress={() => router.push("/cards")}
      >
        <Text className="flex-1 text-lg font-extrabold">{title}</Text>
        <Text className="text-muted-foreground">{total}</Text>
        <Icon as={ChevronRight} size={22} className="text-muted-foreground" />
      </Pressable>
      <View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        className="mx-5 flex-row items-center gap-0.5 overflow-hidden rounded-md"
        style={{ height: SWOLLEN_HEIGHT }}
        onLayout={() => setGrown(true)}
      >
        {filled.length === 0 && (
          <View
            className="flex-1 rounded-md bg-muted"
            style={{ height: BAR_HEIGHT }}
          />
        )}
        {filled.map(({ status, color, count }, index) => {
          const isLast = index === filled.length - 1;
          return (
            <Animated.View
              key={status}
              style={[
                // The last one takes what is left, so the bar is always full.
                isLast
                  ? { flex: 1 }
                  : {
                      width: grown ? `${(count / cards.length) * 100}%` : "0%",
                    },
                {
                  height: held === status ? SWOLLEN_HEIGHT : BAR_HEIGHT,
                  opacity: held === null || held === status ? 1 : 0.38,
                  transitionProperty: ["width", "height", "opacity"],
                  transitionDuration: [ms(950), ms(500), ms(300)],
                  transitionDelay: [ms(index * 90 + 120), 0, 0],
                  transitionTimingFunction: [GROW, SWELL, "ease"],
                },
              ]}
            >
              <View
                className={cn(
                  "flex-1 rounded-[3px]",
                  color,
                  index === 0 && "rounded-l-md",
                  isLast && "rounded-r-md",
                )}
              />
            </Animated.View>
          );
        })}
      </View>
      <View className="flex-row flex-wrap justify-between px-3">
        {segments.map(({ status, color, count }) => (
          <Pressable
            key={status}
            role="button"
            aria-label={`${t(`cards.status.${status}`)}: ${count}`}
            testID={`meter-${status}`}
            className="min-h-12 flex-row items-center gap-1.5 rounded-xl px-2 active:bg-muted"
            onPressIn={() => setHeld(status)}
            onPressOut={() => setHeld(null)}
            onPress={() =>
              router.push({ pathname: "/cards", params: { status } })
            }
          >
            <View className={cn("h-2.5 w-2.5 rounded-full", color)} />
            <Text className="text-sm text-muted-foreground">
              {t(`cards.status.${status}`)}
            </Text>
            <Text className="text-sm font-extrabold">{count}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
