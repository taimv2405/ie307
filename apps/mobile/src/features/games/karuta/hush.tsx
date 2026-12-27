import { View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { useMotionMs } from "@/lib/motion";

import { useKarutaColors } from "./karuta-colors";

const SIZE = 62;
const HUSH = cubicBezier(0.3, 0, 0.4, 1);
const gather = {
  from: { opacity: 0.25, transform: [{ scale: 1.45 }, { rotate: "-70deg" }] },
  to: { opacity: 1, transform: [{ scale: 0.8 }, { rotate: "25deg" }] },
};

export function Hush() {
  const ms = useMotionMs();
  const colors = useKarutaColors();
  return (
    <Animated.View
      aria-hidden
      style={{
        width: SIZE,
        height: SIZE,
        animationName: ms(1) > 0 ? gather : undefined,
        animationDuration: ms(2_900),
        animationTimingFunction: HUSH,
        animationFillMode: "both",
      }}
    >
      <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100">
        <Path
          d="M62 9 C35 2 9 21 8 49 C7 78 30 96 56 92 C82 88 95 65 90 42 C87 27 79 17 69 12 C81 23 86 38 83 53 C79 74 62 85 45 82 C25 79 14 62 18 42 C21 24 38 11 62 13 Z"
          fill={colors.panelInk}
        />
      </Svg>
    </Animated.View>
  );
}

const BARS = [0.45, 0.8, 1, 0.65, 0.9];
const wave = (share: number) => ({
  "0%": { transform: [{ scaleY: 0.25 }] },
  "50%": { transform: [{ scaleY: share }] },
  "100%": { transform: [{ scaleY: 0.25 }] },
});
const WAVES = BARS.map(wave);

export function VoiceWave({ isOn }: { isOn: boolean }) {
  const ms = useMotionMs();
  const colors = useKarutaColors();
  return (
    <View aria-hidden className="h-9 flex-row items-center gap-1">
      {WAVES.map((motion, index) => (
        <Animated.View
          key={index}
          style={{
            width: 5,
            height: 34,
            borderRadius: 3,
            backgroundColor: colors.crimson,
            transform: [{ scaleY: isOn ? BARS[index] * 0.7 : 0.18 }],
            animationName: isOn && ms(1) > 0 ? motion : undefined,
            animationDuration: ms(520 + index * 70),
            animationIterationCount: "infinite",
          }}
        />
      ))}
    </View>
  );
}
