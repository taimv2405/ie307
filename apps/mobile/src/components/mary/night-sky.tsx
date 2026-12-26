// Lucian UX/UI Prompt #447 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#447

import type { MaryHaunting } from "@ie307/contracts";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { NIGHT_COLORS } from "./night-theme";

const STARS = [
  { left: 4, top: 19, size: 10, delay: 0 },
  { left: 22, top: 3.4, size: 7, delay: -900 },
  { left: 47, top: 4, size: 6, delay: -1_700 },
  { left: 60, top: 17, size: 9, delay: -400 },
  { left: 7, top: 24, size: 6, delay: -2_100 },
  { left: 91, top: 27, size: 7, delay: -1_300 },
] as const;
const SPARK = "M5 0Q5 5 10 5Q5 5 5 10Q5 5 0 5Q5 5 5 0Z";

const twinkle = {
  "0%": { opacity: 0.85, transform: [{ scale: 1 }] },
  "50%": { opacity: 0.3, transform: [{ scale: 0.7 }] },
  "100%": { opacity: 0.85, transform: [{ scale: 1 }] },
};

type NightSkyProps = {
  haunting: MaryHaunting;
  hasMoon?: boolean;
  hasStars?: boolean;
};

export function NightSky({
  haunting,
  hasMoon = true,
  hasStars = true,
}: NightSkyProps) {
  const isStill = useReducedMotion();
  const colors = NIGHT_COLORS[haunting];
  const id = `sky-${haunting}`;
  const [size, setSize] = useState({ width: 0, height: 0 });

  return (
    <View
      style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
    >
      <Svg {...size}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.sky[0]} />
            <Stop offset="0.55" stopColor={colors.sky[1]} />
            <Stop offset="1" stopColor={colors.sky[2]} />
          </LinearGradient>
          <RadialGradient id={`${id}-halo`} cx="74%" cy="7%" r="60%">
            <Stop offset="0" stopColor={colors.halo} stopOpacity="0.34" />
            <Stop offset="1" stopColor={colors.halo} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
        {hasMoon && (
          <Rect width="100%" height="100%" fill={`url(#${id}-halo)`} />
        )}
      </Svg>
      {(hasStars ? STARS : []).map(({ left, top, size, delay }) => (
        <Animated.View
          key={left}
          style={{
            position: "absolute",
            left: `${left}%`,
            top: `${top}%`,
            opacity: 0.7,
            ...(!isStill && {
              animationName: twinkle,
              animationDuration: 3_600,
              animationDelay: delay,
              animationIterationCount: "infinite",
              animationTimingFunction: "ease-in-out",
            }),
          }}
        >
          <Svg width={size} height={size} viewBox="0 0 10 10">
            <Path d={SPARK} fill={colors.moon} />
          </Svg>
        </Animated.View>
      ))}
      {hasMoon && (
        <View style={{ position: "absolute", right: 74, top: "4.6%" }}>
          <Svg width={44} height={44} viewBox="0 0 62 62">
            <Defs>
              <RadialGradient id={`${id}-moon`} cx="35%" cy="30%" r="80%">
                <Stop offset="0" stopColor="#FFFFFF" />
                <Stop offset="0.65" stopColor={colors.moon} />
                <Stop offset="1" stopColor={colors.halo} />
              </RadialGradient>
            </Defs>
            <Circle cx="31" cy="31" r="29" fill={`url(#${id}-moon)`} />
            <Circle cx="22" cy="24" r="6.5" fill="#000" opacity="0.1" />
            <Circle cx="40" cy="38" r="8" fill="#000" opacity="0.1" />
            <Circle cx="39" cy="18" r="3.6" fill="#000" opacity="0.1" />
          </Svg>
        </View>
      )}
    </View>
  );
}
