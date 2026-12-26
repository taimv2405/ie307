import { View } from "react-native";
import Animated from "react-native-reanimated";

import { LUCIAN_EASE, useMotionMs } from "@/lib/motion";

type ProgressBarProps = {
  /** From 0 to 1. */
  part: number;
  label: string;
};

export function ProgressBar({ part, label }: ProgressBarProps) {
  const ms = useMotionMs();
  return (
    <View
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(part * 100)}
      className="h-3 flex-1 overflow-hidden rounded-full bg-muted"
    >
      <Animated.View
        style={{
          height: "100%",
          width: `${part * 100}%`,
          transitionProperty: "width",
          transitionDuration: ms(700),
          transitionTimingFunction: LUCIAN_EASE,
        }}
      >
        <View className="flex-1 rounded-full bg-primary" />
      </Animated.View>
    </View>
  );
}
