import { StyleSheet, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

import { useStonesColors } from "./stones-colors";

const FAR =
  "M0 128 C60 96 104 112 158 120 S262 84 318 104 S372 118 400 108 V900 H0Z";
const NEAR =
  "M0 176 C54 158 96 168 148 178 S236 196 288 176 S362 150 400 164 V900 H0Z";
const LAYERS = [
  "M0 330 C90 318 170 342 260 330 S360 322 400 332",
  "M0 480 C70 492 160 472 240 486 S350 494 400 478",
  "M0 640 C100 628 190 650 280 636 S370 630 400 642",
];

export function DuskScene() {
  const colors = useStonesColors();
  return (
    <View
      aria-hidden
      style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 800"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="stones-sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.skyTop} />
            <Stop offset="0.55" stopColor={colors.skyMiddle} />
            <Stop offset="1" stopColor={colors.skyBottom} />
          </LinearGradient>
          <LinearGradient id="stones-ground" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.nearDune} />
            <Stop offset="0.5" stopColor={colors.ground} />
            <Stop offset="1" stopColor={colors.ground} />
          </LinearGradient>
        </Defs>
        <Rect width="400" height="220" fill="url(#stones-sky)" />
        <Circle cx="318" cy="74" r="34" fill={colors.sun} opacity={0.35} />
        <Circle cx="318" cy="74" r="22" fill={colors.sun} />
        <Path d={FAR} fill={colors.farDune} />
        <Path d={NEAR} fill="url(#stones-ground)" />
        {LAYERS.map((layer) => (
          <Path
            key={layer}
            d={layer}
            stroke={colors.stoneEdge}
            strokeWidth={2}
            opacity={0.25}
            fill="none"
          />
        ))}
      </Svg>
    </View>
  );
}
