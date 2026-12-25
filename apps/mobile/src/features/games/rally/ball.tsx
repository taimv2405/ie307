// Lucian UX/UI Prompt #442 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#442

import { View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";

import { useMotionMs } from "@/lib/motion";

export const BALL_MS = 620;
const SIZE = 46;
const FLIGHT = cubicBezier(0.45, 0, 0.55, 1);

type BallProps = { width: number; isIncoming: boolean };

export function Ball({ width, isIncoming }: BallProps) {
  const ms = useMotionMs();
  if (ms(1) === 0) return null;

  const near = { x: width / 2 - SIZE / 2, y: 64 };
  const far = { x: width - 70, y: -24 };
  const [from, to] = isIncoming ? [far, near] : [near, far];
  const place = (share: number, scale: number, opacity: number) => ({
    opacity,
    transform: [
      { translateX: from.x + (to.x - from.x) * share },
      {
        translateY:
          from.y + (to.y - from.y) * share + Math.sin(share * Math.PI) * 56,
      },
      { rotate: `${share * (isIncoming ? -320 : 320)}deg` },
      { scale },
    ],
  });

  return (
    <View
      aria-hidden
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <Animated.View
        style={{
          position: "absolute",
          width: SIZE,
          height: SIZE,
          opacity: 0,
          animationName: {
            "0%": place(0, 0.5, 1),
            "20%": place(0.2, 0.8, 1),
            "40%": place(0.4, 1.15, 1),
            "60%": place(0.6, 1.25, 1),
            "80%": place(0.8, 1.15, 1),
            "94%": place(1, 1, 1),
            "100%": place(1, 1.7, 0),
          },
          animationDuration: BALL_MS,
          animationTimingFunction: FLIGHT,
          animationFillMode: "forwards",
        }}
      >
        <Svg width={SIZE} height={SIZE} viewBox="0 0 46 46">
          <Defs>
            <RadialGradient id="ball" cx="36%" cy="30%" r="75%">
              <Stop offset="0" stopColor="#F4FF9A" />
              <Stop offset="0.6" stopColor="#C6E03A" />
              <Stop offset="1" stopColor="#83A01A" />
            </RadialGradient>
          </Defs>
          <Circle cx={23} cy={23} r={21} fill="url(#ball)" />
          <Path
            d="M6 11 Q21 23 6 35 M40 11 Q25 23 40 35"
            stroke="#FFFFFF"
            strokeWidth={2.6}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
