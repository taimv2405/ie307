// Lucian UX/UI Prompt #344 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#344

import { useColorScheme } from "nativewind";
import { StyleSheet, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { LUCIAN_EASE, useMotionMs } from "@/lib/motion";

const DROP = cubicBezier(0.3, 1.35, 0.5, 1);

const PALETTE = {
  light: {
    land: "#E6EEF2",
    block: "#D5E1E8",
    park: "#BFE3B8",
    river: "#9FD2F7",
    road: "#FFFFFF",
  },
  dark: {
    land: "#1A2736",
    block: "#223447",
    park: "#24503A",
    river: "#1F4E78",
    road: "#33475C",
  },
} as const;
const PIN = "#E5484D";

const PIN_WIDTH = 36;
const PIN_HEIGHT = 46;

const pinDrop = {
  from: { opacity: 0, transform: [{ translateY: -90 }] },
  "40%": { opacity: 1 },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};
const ripple = {
  from: { opacity: 0.9, transform: [{ scale: 0.2 }] },
  to: { opacity: 0, transform: [{ scale: 1.6 }] },
};

type CityMapProps = {
  /** The pin drops again each time this changes. */
  pinKey: string | null;
};

/** A drawing, not a real map: the city's name next to it says where it is. */
export function CityMap({ pinKey }: CityMapProps) {
  const { colorScheme } = useColorScheme();
  const ms = useMotionMs();
  const colors = PALETTE[colorScheme === "dark" ? "dark" : "light"];

  return (
    <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 340 190"
        preserveAspectRatio="xMidYMid slice"
      >
        <Rect width={340} height={190} fill={colors.land} />
        <Path
          d="M14 14h70v44H14zM104 10h56v48h-56zM14 78h48v52H14zM250 96h76v50h-76zM180 10h34v30h-34zM104 150h60v40h-60z"
          fill={colors.block}
        />
        <Path d="M236 12h92v56h-92zM14 148h70v40H14z" fill={colors.park} />
        <Path
          d="M-10 172C70 118 120 142 176 104S270 44 356 78"
          fill="none"
          stroke={colors.river}
          strokeWidth={20}
        />
        <Path
          d="M94-10v210M226-10v210M-10 68h360M-10 138h360"
          fill="none"
          stroke={colors.road}
          strokeWidth={8}
        />
        <Path
          d="M170-10v90M280 68v130M-10 104h104"
          fill="none"
          stroke={colors.road}
          strokeWidth={4}
        />
      </Svg>

      {pinKey !== null && (
        <View key={pinKey} style={styles.spot}>
          <Animated.View
            style={[
              styles.ripple,
              {
                animationName: ripple,
                animationDuration: ms(800),
                animationDelay: ms(260),
                animationTimingFunction: LUCIAN_EASE,
                animationFillMode: "both",
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pin,
              {
                animationName: pinDrop,
                animationDuration: ms(520),
                animationTimingFunction: DROP,
                animationFillMode: "both",
              },
            ]}
          >
            <Svg width={PIN_WIDTH} height={PIN_HEIGHT} viewBox="0 0 36 46">
              <Path
                d="M18 45C18 45 34 28 34 17A16 16 0 1 0 2 17C2 28 18 45 18 45Z"
                fill={PIN}
              />
              <Circle cx={18} cy={17} r={6} fill="#FFFFFF" />
            </Svg>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The tip of the pin, above the card that covers the bottom of the map.
  spot: { position: "absolute", left: "50%", top: 84 },
  pin: {
    position: "absolute",
    left: -PIN_WIDTH / 2,
    top: -PIN_HEIGHT,
  },
  ripple: {
    position: "absolute",
    left: -30,
    top: -12,
    width: 60,
    height: 24,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: PIN,
  },
});
