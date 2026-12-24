// Lucian UX/UI Prompt #078 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#078

import { View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

const bounce = {
  "0%": { opacity: 0.5, transform: [{ translateY: 0 }] },
  "30%": { opacity: 1, transform: [{ translateY: -4 }] },
  "60%": { opacity: 0.5, transform: [{ translateY: 0 }] },
  "100%": { opacity: 0.5, transform: [{ translateY: 0 }] },
};

export function TypingDots() {
  const reducedMotion = useReducedMotion();

  return (
    <View
      aria-hidden
      className="flex-row gap-1.5 self-start rounded-[20px] rounded-bl-[6px] border border-outline bg-card px-4 py-3.5"
    >
      {[0, 150, 300].map((delay) => (
        <Animated.View
          key={delay}
          style={{
            animationName: reducedMotion ? undefined : bounce,
            animationDuration: 1200,
            animationDelay: delay,
            animationIterationCount: "infinite",
          }}
        >
          <View className="h-2 w-2 rounded-full bg-muted-foreground" />
        </Animated.View>
      ))}
    </View>
  );
}
