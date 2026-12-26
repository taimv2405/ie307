import { useId } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import type { Shine } from "./papers";

type Band = readonly [offset: number, color: string, opacity: number];

const BANDS: Record<Shine, readonly Band[]> = {
  soft: [
    [0.42, "#ffffff", 0],
    [0.5, "#ffffff", 0.34],
    [0.58, "#ffffff", 0],
  ],
  dim: [
    [0.42, "#ffffff", 0],
    [0.5, "#ffffff", 0.16],
    [0.58, "#ffffff", 0],
  ],
  silver: [
    [0.3, "#ffffff", 0],
    [0.42, "#ffffff", 0.75],
    [0.48, "#ffffff", 0.1],
    [0.55, "#ffffff", 0.6],
    [0.68, "#ffffff", 0],
  ],
  gold: [
    [0.3, "#fffbe0", 0],
    [0.42, "#fffbe0", 0.8],
    [0.48, "#fff3b0", 0.1],
    [0.55, "#fffbe0", 0.6],
    [0.68, "#fffbe0", 0],
  ],
  rainbow: [
    [0.22, "#ff7ac8", 0],
    [0.34, "#ff7ac8", 0.45],
    [0.42, "#ffe36e", 0.45],
    [0.5, "#6effc4", 0.5],
    [0.58, "#62c8ff", 0.5],
    [0.66, "#b58bff", 0.45],
    [0.78, "#b58bff", 0],
  ],
};

/** Wide enough that its edges never come into view. */
const SPREAD = 2.4;

type CardShineProps = {
  shine: Shine;
  /** How far the card is tilted, from -1 to 1. */
  tilt: SharedValue<number>;
  width: number;
  height: number;
};

/** Light that runs over the card while it is tilted. */
export function CardShine({ shine, tilt, width, height }: CardShineProps) {
  const id = useId().replace(/[^\w-]/g, "");
  const wide = width * SPREAD;

  const moved = useAnimatedStyle(() => ({
    transform: [
      { translateX: (width - wide) / 2 + tilt.get() * width * 0.62 },
      { skewX: "-18deg" },
    ],
  }));

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { width: wide, height, pointerEvents: "none" },
        moved,
      ]}
    >
      <Svg width={wide} height={height}>
        <Defs>
          <LinearGradient id={`shine-${id}`} x1="0" y1="0" x2="1" y2="0">
            {BANDS[shine].map(([offset, color, opacity]) => (
              <Stop
                key={offset}
                offset={offset}
                stopColor={color}
                stopOpacity={opacity}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width={wide} height={height} fill={`url(#shine-${id})`} />
      </Svg>
    </Animated.View>
  );
}
