// Lucian UX/UI Prompt #246 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#246

import { View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

const SIZE = 24;
const BAR_WIDTH = 8;
const LOW = 5;
/** Third place grows first and first place last, like when prizes are given. */
const BARS = [
  { place: 3, left: 14, height: 7, delay: 120 },
  { place: 2, left: 2, height: 10, delay: 200 },
  { place: 1, left: 8, height: 14, delay: 280 },
];

type RankingIconProps = {
  color: string;
  /** Lowers the podium, so that it can grow again the next time. */
  isLow?: boolean;
};

/** A podium with a star above first place. */
export function RankingIcon({ color, isLow = false }: RankingIconProps) {
  const ms = useMotionMs();

  return (
    <View style={{ width: SIZE, height: SIZE }}>
      {BARS.map(({ place, left, height, delay }) => (
        <Animated.View
          key={place}
          style={{
            position: "absolute",
            left,
            bottom: 1,
            width: BAR_WIDTH,
            height: isLow ? LOW : height,
            borderWidth: 2,
            borderColor: color,
            borderTopLeftRadius: place === 3 ? 0 : 2.5,
            borderTopRightRadius: place === 2 ? 0 : 2.5,
            borderBottomLeftRadius: place === 2 ? 2.5 : 0,
            borderBottomRightRadius: place === 3 ? 2.5 : 0,
            transitionProperty: "height",
            transitionDuration: ms(520),
            transitionDelay: isLow ? 0 : ms(delay),
            transitionTimingFunction: LUCIAN_SPRING,
          }}
        />
      ))}
      <Animated.View
        style={{
          position: "absolute",
          left: 8,
          top: 0,
          opacity: isLow ? 0 : 1,
          transform: [{ scale: isLow ? 0.2 : 1 }],
          transitionProperty: ["opacity", "transform"],
          transitionDuration: ms(380),
          transitionDelay: isLow ? 0 : ms(620),
          transitionTimingFunction: isLow ? LUCIAN_EASE : LUCIAN_SPRING,
        }}
      >
        <Svg width={8} height={8} viewBox="0 0 8 8">
          <Path
            d="M4 .3 5.1 2.6 7.7 3 5.8 4.8 6.3 7.4 4 6.1 1.7 7.4 2.2 4.8 .3 3 2.9 2.6Z"
            fill={color}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
