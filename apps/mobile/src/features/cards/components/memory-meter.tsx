// Lucian UX/UI Prompt #472 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#472

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import type { CardStatus, LearningCard } from "@/lib/learning/types";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** The best known first, so the bar fills up from the left over time. */
const ORDER = ["known", "learning", "new"] as const;
const FILL: Record<CardStatus, string> = {
  known: "bg-success",
  learning: "bg-warm",
  new: "bg-primary",
};
const BAR_HEIGHT = 28;

type MemoryMeterProps = {
  cards: LearningCard[];
  picked: CardStatus | null;
  /** Null shows every word again. */
  onPick: (status: CardStatus | null) => void;
};

/** How well the whole book is known. Picking a part shows only its words. */
export function MemoryMeter({ cards, picked, onPick }: MemoryMeterProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const [isGrown, setIsGrown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsGrown(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const parts = ORDER.map((status) => {
    const count = cards.filter((card) => card.status === status).length;
    return { status, count, share: count / Math.max(1, cards.length) };
  });
  const pickedPart = parts.find(({ status }) => status === picked);

  return (
    <View className="gap-1">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text role="heading" className="text-lg font-extrabold">
          {t("cards.meter.title")}
        </Text>
        <Text
          aria-live="polite"
          style={{ fontVariant: ["tabular-nums"] }}
          className="text-sm font-bold text-muted-foreground"
        >
          {pickedPart
            ? t("cards.meter.part", {
                count: pickedPart.count,
                percent: Math.round(pickedPart.share * 100),
              })
            : t("cards.meter.total", { count: cards.length })}
        </Text>
      </View>
      <View
        aria-hidden
        style={{ height: BAR_HEIGHT }}
        className="flex-row items-center gap-0.5"
      >
        {parts
          .filter(({ count }) => count > 0)
          .map(({ status, share }) => (
            <Animated.View
              key={status}
              style={{
                width: isGrown ? `${share * 100}%` : "0%",
                minWidth: 8,
                flexShrink: 1,
                height: picked === status ? 22 : 12,
                opacity: picked && picked !== status ? 0.35 : 1,
                transitionProperty: ["width", "height", "opacity"],
                transitionDuration: [ms(950), ms(450), ms(300)],
                transitionTimingFunction: [
                  LUCIAN_EASE,
                  LUCIAN_SPRING,
                  LUCIAN_EASE,
                ],
              }}
            >
              <View className={cn("flex-1 rounded-md", FILL[status])} />
            </Animated.View>
          ))}
      </View>
      <View className="-mx-1 flex-row gap-1">
        {parts.map(({ status, count }) => {
          const isPicked = picked === status;
          return (
            <Pressable
              key={status}
              role="button"
              aria-pressed={isPicked}
              aria-label={t("cards.meter.filter", {
                status: t(`cards.status.${status}`),
                count,
              })}
              testID={`cards-filter-${status}`}
              disabled={count === 0 && !isPicked}
              onPress={() => onPick(isPicked ? null : status)}
              className={cn(
                "min-h-12 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-1 active:opacity-70",
                isPicked && "bg-muted",
                count === 0 && "opacity-50",
              )}
            >
              <View className={cn("h-2.5 w-2.5 rounded-full", FILL[status])} />
              <Text
                numberOfLines={1}
                className="shrink text-sm font-bold"
                maxFontSizeMultiplier={1.3}
              >
                {t(`cards.status.${status}`)}
              </Text>
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                className="text-sm font-extrabold text-muted-foreground"
                maxFontSizeMultiplier={1.3}
              >
                {count}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
