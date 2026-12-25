import { useColorScheme } from "nativewind";
import { View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import Svg, {
  Defs,
  Ellipse,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { useMotionMs } from "@/lib/motion";

import { CURTAIN, THEATER } from "./rally-art";
import type { Size } from "./stage-plan";

const HORIZON = 0.44;
const PLANKS = [-0.9, -0.55, -0.26, 0, 0.26, 0.55, 0.9];
const OPEN_EDGE = 20;
const SWISH = cubicBezier(0.5, 0, 0.2, 1);
const VALANCE = 24;

export function TheaterBack({ width, height }: Size) {
  const { colorScheme } = useColorScheme();
  const colors = THEATER[colorScheme ?? "light"];
  const horizon = height * HORIZON;

  return (
    <Svg width={width} height={height} style={{ position: "absolute" }}>
      <Defs>
        <LinearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.wallTop} />
          <Stop offset="1" stopColor={colors.wallBottom} />
        </LinearGradient>
        <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.floorTop} />
          <Stop offset="1" stopColor={colors.floorBottom} />
        </LinearGradient>
        <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.glow} stopOpacity={0.85} />
          <Stop offset="1" stopColor={colors.glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={horizon + 1} fill="url(#wall)" />
      <Ellipse
        cx={width / 2}
        cy={horizon * 0.62}
        rx={width * 0.52}
        ry={horizon * 0.9}
        fill="url(#glow)"
      />
      <Rect
        y={horizon}
        width={width}
        height={height - horizon}
        fill="url(#floor)"
      />
      {PLANKS.map((place) => (
        <Line
          key={place}
          x1={width / 2 + place * width * 0.62}
          x2={width / 2 + place * width * 1.35}
          y1={horizon}
          y2={height}
          stroke={colors.plank}
          strokeOpacity={0.35}
          strokeWidth={1.5}
        />
      ))}
      <Rect
        y={horizon - 2}
        width={width}
        height={4}
        fill={colors.plank}
        opacity={0.45}
      />
      <Ellipse
        cx={width / 2}
        cy={height * 0.72}
        rx={width * 0.44}
        ry={height * 0.2}
        fill="url(#glow)"
        opacity={0.42}
      />
    </Svg>
  );
}

function CurtainHalf({ width, height }: Size) {
  const fold = width / 5;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="fold" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={CURTAIN.dark} />
          <Stop offset="0.45" stopColor={CURTAIN.light} />
          <Stop offset="1" stopColor={CURTAIN.dark} />
        </LinearGradient>
      </Defs>
      {[0, 1, 2, 3, 4].map((index) => (
        <Path
          key={index}
          d={`M${index * fold} 0 H${(index + 1) * fold} V${height - 5} Q${(index + 0.5) * fold} ${height + 5} ${index * fold} ${height - 5} Z`}
          fill="url(#fold)"
        />
      ))}
      <Rect y={height - 12} width={width} height={3} fill={CURTAIN.gold} />
    </Svg>
  );
}

type TheaterFrontProps = Size & { playKey: string };

export function TheaterFront({ width, height, playKey }: TheaterFrontProps) {
  const ms = useMotionMs();
  const half = width / 2 + 6;
  const away = half - OPEN_EDGE;
  const scallops = 9;
  const step = width / scallops;
  const edge = Array.from(
    { length: scallops },
    (_, index) =>
      `Q${(index + 0.5) * step} ${VALANCE + 9} ${(index + 1) * step} ${VALANCE - 6}`,
  ).join(" ");

  return (
    <View
      aria-hidden
      style={{ position: "absolute", width, height, pointerEvents: "none" }}
    >
      {([-1, 1] as const).map((side) => (
        <Animated.View
          key={`${side}-${playKey}`}
          style={{
            position: "absolute",
            top: 0,
            left: side === -1 ? 0 : undefined,
            right: side === 1 ? 0 : undefined,
            transform: [{ translateX: side * away }],
            animationName: {
              from: { transform: [{ translateX: 0 }] },
              to: { transform: [{ translateX: side * away }] },
            },
            animationDuration: ms(720),
            animationTimingFunction: SWISH,
            animationFillMode: "both",
          }}
        >
          <CurtainHalf width={half} height={height} />
        </Animated.View>
      ))}
      <Svg width={width} height={VALANCE + 8} style={{ position: "absolute" }}>
        <Path d={`M0 ${VALANCE - 6} ${edge} V0 H0 Z`} fill={CURTAIN.main} />
        <Path
          d={`M0 ${VALANCE - 6} ${edge}`}
          fill="none"
          stroke={CURTAIN.gold}
          strokeWidth={3}
        />
        <Rect width={width} height={5} fill={CURTAIN.dark} />
      </Svg>
    </View>
  );
}
