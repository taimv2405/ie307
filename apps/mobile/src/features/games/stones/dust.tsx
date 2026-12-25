import { useState } from "react";
import { View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { useStonesColors } from "./stones-colors";

const COUNT = 10;
const SETTLE = cubicBezier(0.12, 0.7, 0.3, 1);

function blow(index: number) {
  const side = index % 2 === 0 ? 1 : -1;
  const x = side * (24 + Math.random() * 46);
  const y = -8 - Math.random() * 26;
  return {
    size: 4 + Math.random() * 7,
    left: `${20 + Math.random() * 60}%` as const,
    motion: {
      "0%": {
        opacity: 0,
        transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 0.4 }],
      },
      "25%": {
        opacity: 0.75,
        transform: [{ translateX: x * 0.5 }, { translateY: y }, { scale: 1 }],
      },
      "100%": {
        opacity: 0,
        transform: [{ translateX: x }, { translateY: y + 22 }, { scale: 1.7 }],
      },
    },
  };
}

export function Dust() {
  const reducedMotion = useReducedMotion();
  const colors = useStonesColors();
  const [grains] = useState(() =>
    Array.from({ length: COUNT }, (_, index) => blow(index)),
  );
  if (reducedMotion) return null;
  return (
    <View
      aria-hidden
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {grains.map(({ size, left, motion }, index) => (
        <Animated.View
          key={index}
          style={{
            position: "absolute",
            bottom: 6,
            left,
            width: size,
            height: size,
            borderRadius: size,
            backgroundColor: colors.dust,
            animationName: motion,
            animationDuration: 900,
            animationDelay: 180 + index * 14,
            animationTimingFunction: SETTLE,
            animationFillMode: "both",
          }}
        />
      ))}
    </View>
  );
}
