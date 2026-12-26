import { type ReactNode, useEffect } from "react";
import type { ColorValue } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Path } from "react-native-svg";

import type { Point } from "./projection";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const DASHES = [2, 8];
const DASH_LENGTH = 10;
/** How far the line bends up, for each pixel of its length. */
const BEND = 0.24;

function getBend(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return {
    x: (from.x + to.x) / 2,
    y: (from.y + to.y) / 2 - length * BEND * 2,
  };
}

/** The highest part of the line between two points. */
export function getLineTop(from: Point, to: Point): Point {
  const bend = getBend(from, to);
  return {
    x: (from.x + 2 * bend.x + to.x) / 4,
    y: (from.y + 2 * bend.y + to.y) / 4,
  };
}

type FlowLineProps = {
  from: Point;
  to: Point;
  color: ColorValue;
  /** Keeps the line readable on top of the land. */
  casing: ColorValue;
};

/** A bent line whose dots travel from one point to the other. */
export function FlowLine({
  from,
  to,
  color,
  casing,
}: FlowLineProps): ReactNode {
  const reducedMotion = useReducedMotion();
  const flow = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    flow.set(
      withRepeat(
        withTiming(-DASH_LENGTH, { duration: 520, easing: Easing.linear }),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(flow);
  }, [flow, reducedMotion]);

  const dashes = useAnimatedProps(() => ({ strokeDashoffset: flow.get() }));
  const bend = getBend(from, to);
  const path = `M${from.x} ${from.y}Q${bend.x} ${bend.y} ${to.x} ${to.y}`;

  return (
    <>
      <Path
        d={path}
        fill="none"
        stroke={casing}
        strokeOpacity={0.85}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <AnimatedPath
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray={DASHES}
        animatedProps={dashes}
      />
    </>
  );
}
