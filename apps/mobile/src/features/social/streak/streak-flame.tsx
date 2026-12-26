// Lucian UX/UI Prompt #379 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#379

import { View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Illustration } from "@/components/illustration";
import { Text } from "@/components/ui/text";
import { LUCIAN_EASE, useMotionMs } from "@/lib/motion";

const FLARE = cubicBezier(0.3, 1.5, 0.5, 1);
/** Where each spark flies, next to the middle of the flame. */
const SPARKS = [-26, -15, -5, 6, 16, 27];

const flare = {
  "0%": { transform: [{ scale: 0.7 }] },
  "45%": { transform: [{ scale: 1.3 }] },
  "100%": { transform: [{ scale: 1 }] },
};

function fly(x: number) {
  return {
    "0%": { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }] },
    "25%": { opacity: 1 },
    "100%": {
      opacity: 0,
      transform: [{ translateX: x }, { translateY: -44 + Math.abs(x) / 2 }],
    },
  };
}

/** Flares up and throws sparks when it appears. */
export function StreakFlame({ size }: { size: number }) {
  const ms = useMotionMs();

  return (
    <View aria-hidden style={{ width: size, height: size }}>
      {SPARKS.map((x, index) => (
        <Animated.View
          key={x}
          style={{
            position: "absolute",
            left: size / 2 - 2.5,
            top: size * 0.3,
            opacity: 0,
            animationName: fly((x * size) / 44),
            animationDuration: ms(900),
            animationDelay: ms(180 + index * 60),
            animationTimingFunction: LUCIAN_EASE,
          }}
        >
          <View className="h-[5px] w-[5px] rounded-full bg-warm" />
        </Animated.View>
      ))}
      <Animated.View
        style={{
          transformOrigin: "50% 96%",
          animationName: flare,
          animationDuration: ms(700),
          animationTimingFunction: FLARE,
        }}
      >
        <Illustration name="fire" size={size} />
      </Animated.View>
    </View>
  );
}

function rollUp(height: number) {
  return {
    from: { transform: [{ translateY: 0 }] },
    to: { transform: [{ translateY: -height }] },
  };
}

type RollingDaysProps = { days: number; height: number; className: string };

/** Rolls up from the day before, like a counter wheel. */
export function RollingDays({ days, height, className }: RollingDaysProps) {
  const ms = useMotionMs();

  return (
    <View className="overflow-hidden" style={{ height }}>
      <Animated.View
        style={{
          animationName: rollUp(height),
          animationDuration: ms(500),
          animationDelay: ms(350),
          animationTimingFunction: FLARE,
          animationFillMode: "both",
        }}
      >
        {[days - 1, days].map((value) => (
          <Text
            key={value}
            allowFontScaling={false}
            className={className}
            style={{
              height,
              lineHeight: height,
              fontSize: height * 0.86,
              fontVariant: ["tabular-nums"],
              textAlign: "center",
            }}
          >
            {value}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}
