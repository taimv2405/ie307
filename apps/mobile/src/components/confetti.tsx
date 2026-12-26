// Lucian UX/UI Prompt #093 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#093

import { useState } from "react";
import { View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

const COLORS = ["#0F7AD9", "#F2A93B", "#1FB89A", "#E5486D", "#8B6CFF"];
const COUNT = 26;
const FALL = cubicBezier(0.15, 0.7, 0.4, 1);

function throwPiece(index: number) {
  const angle = Math.PI * (0.12 + 0.76 * Math.random());
  const force = 110 + Math.random() * 130;
  const x = Math.cos(angle) * force;
  const y = -Math.sin(angle) * force;
  const turn = `${Math.round(Math.random() * 900 - 450)}deg`;
  return {
    color: COLORS[index % COLORS.length],
    width: 6 + Math.random() * 5,
    delay: Math.random() * 120,
    motion: {
      "0%": {
        opacity: 1,
        transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: "0deg" }],
      },
      "45%": {
        opacity: 1,
        transform: [{ translateX: x }, { translateY: y }, { rotate: turn }],
      },
      "100%": {
        opacity: 0,
        transform: [
          { translateX: x * 1.25 },
          { translateY: y + 260 },
          { rotate: turn },
        ],
      },
    },
  };
}

export function Confetti() {
  const reducedMotion = useReducedMotion();
  const [pieces] = useState(() =>
    Array.from({ length: COUNT }, (_, index) => throwPiece(index)),
  );
  if (reducedMotion) {
    return null;
  }
  return (
    <View
      aria-hidden
      style={{ position: "absolute", top: 48, pointerEvents: "none" }}
    >
      {pieces.map(({ color, width, delay, motion }, index) => (
        <Animated.View
          key={index}
          style={{
            position: "absolute",
            width,
            height: width * 1.6,
            borderRadius: 2,
            backgroundColor: color,
            animationName: motion,
            animationDuration: 1900,
            animationDelay: 200 + delay,
            animationTimingFunction: FALL,
            animationFillMode: "both",
          }}
        />
      ))}
    </View>
  );
}
