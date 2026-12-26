// Lucian UX/UI Prompt #098 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#098

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { LUCIAN_EASE, useMotionMs } from "@/lib/motion";

/** Often enough that no second is skipped. */
const TICK_MS = 200;
const DIGIT_HEIGHT = 30;

const rollUp = {
  from: { transform: [{ translateY: 0 }] },
  to: { transform: [{ translateY: -DIGIT_HEIGHT }] },
};

export function formatClock(totalSeconds: number): string {
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
}

type SearchClockProps = {
  /** Only read once, as the clock must not jump during a search. */
  startedAt: number;
};

/** Counts how long the search has been going on; only new digits roll. */
export function SearchClock({ startedAt }: SearchClockProps) {
  const { t } = useTranslation();
  const [start] = useState(startedAt);
  const [seconds, setSeconds] = useState(() => getSecondsSince(start));

  useEffect(() => {
    const timer = setInterval(
      () => setSeconds(getSecondsSince(start)),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [start]);

  const time = formatClock(seconds);
  const before = formatClock(Math.max(0, seconds - 1)).padStart(time.length);
  return (
    <View
      accessible
      testID="match-clock"
      role="timer"
      aria-label={t("social.match.waited", { time })}
      className="shrink-0 flex-row rounded-2xl bg-primary-container px-3 py-1"
    >
      {[...time].map((digit, index) => {
        const place = time.length - index;
        return (
          <Digit
            key={`${place}-${digit}`}
            digit={digit}
            previous={before[index]}
          />
        );
      })}
    </View>
  );
}

function getSecondsSince(start: number) {
  return Math.max(0, Math.floor((Date.now() - start) / 1000));
}

type DigitProps = { digit: string; previous: string };

function Digit({ digit, previous }: DigitProps) {
  const ms = useMotionMs();
  // Kept, or a digit that stays would drop its animation halfway.
  const [column] = useState(digit === previous ? [digit] : [previous, digit]);
  return (
    <View className="overflow-hidden" style={{ height: DIGIT_HEIGHT }}>
      <Animated.View
        style={
          column.length > 1 && {
            animationName: rollUp,
            animationDuration: ms(320),
            animationTimingFunction: LUCIAN_EASE,
            animationFillMode: "both",
          }
        }
      >
        {column.map((value, index) => (
          <Text
            key={index}
            allowFontScaling={false}
            className="text-center font-black text-primary-container-foreground"
            style={{
              height: DIGIT_HEIGHT,
              lineHeight: DIGIT_HEIGHT,
              fontSize: 24,
              fontVariant: ["tabular-nums"],
            }}
          >
            {value}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}
