import { useEffect } from "react";
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Circle, Path } from "react-native-svg";

import type { KanjiStroke, Point } from "@/lib/kanji/strokes";
import { useMotionMs } from "@/lib/motion";

export const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** On the square of a kanji. */
export const INK_WIDTH = 6;

export const INK = {
  strokeWidth: INK_WIDTH,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

function toLine(points: readonly Point[]): string {
  "worklet";
  return points
    .map(({ x, y }, i) => `${i === 0 ? "M" : "L"}${x} ${y}`)
    .join("");
}

type SettlingStrokeProps = {
  /** As it was drawn, with as many points as the stroke. */
  drawn: readonly Point[];
  stroke: KanjiStroke;
  color: string;
};

/** What was drawn slides into the place where the stroke belongs. */
export function SettlingStroke({ drawn, stroke, color }: SettlingStrokeProps) {
  const ms = useMotionMs();
  const duration = ms(200);
  const progress = useSharedValue(0);
  const { path, points } = stroke;

  useEffect(() => {
    progress.set(withTiming(1, { duration, easing: Easing.out(Easing.cubic) }));
  }, [duration, progress]);

  const animatedProps = useAnimatedProps(() => {
    const share = progress.get();
    if (share === 1) return { d: path };
    return {
      d: toLine(
        points.map(({ x, y }, i) => ({
          x: drawn[i].x + (x - drawn[i].x) * share,
          y: drawn[i].y + (y - drawn[i].y) * share,
        })),
      ),
    };
  });

  return <AnimatedPath {...INK} stroke={color} animatedProps={animatedProps} />;
}

/** A stroke that was not right goes away again. */
export function FadingStroke({
  drawn,
  color,
}: {
  drawn: readonly Point[];
  color: string;
}) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.set(withDelay(180, withTiming(0, { duration: 420 })));
  }, [opacity]);

  const animatedProps = useAnimatedProps(() => ({ opacity: opacity.get() }));

  return (
    <AnimatedPath
      {...INK}
      d={toLine(drawn)}
      stroke={color}
      animatedProps={animatedProps}
    />
  );
}

/** Draws itself after a while, as a brush would. */
export function PlayedStroke({
  stroke,
  delay,
  duration,
  color,
}: {
  stroke: KanjiStroke;
  delay: number;
  duration: number;
  color: string;
}) {
  const ms = useMotionMs();
  const drawMs = ms(duration);
  const progress = useSharedValue(0);
  // A dash that is a bit too long hides the round end before it starts.
  const length = stroke.length + INK_WIDTH;

  useEffect(() => {
    progress.set(
      withDelay(
        delay,
        withTiming(1, {
          duration: drawMs,
          easing: Easing.inOut(Easing.quad),
        }),
      ),
    );
  }, [delay, drawMs, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress.get()),
    opacity: progress.get() === 0 ? 0 : 1,
  }));

  return (
    <AnimatedPath
      {...INK}
      d={stroke.path}
      stroke={color}
      strokeDasharray={[length, length]}
      animatedProps={animatedProps}
    />
  );
}

type GuideProps = { stroke: KanjiStroke; color: string; dotColor: string };

/** Where the next stroke goes: a dot starts at its beginning and runs along. */
export function Guide({ stroke, color, dotColor }: GuideProps) {
  const runMs = useMotionMs()(500 + stroke.length * 9);
  const progress = useSharedValue(0);
  const { path, points } = stroke;

  useEffect(() => {
    if (runMs === 0) return;
    progress.set(0);
    progress.set(
      withRepeat(
        // Past 1 it rests at the end and fades.
        withTiming(1.5, { duration: runMs, easing: Easing.linear }),
        -1,
      ),
    );
  }, [progress, runMs]);

  const runner = useAnimatedProps(() => {
    const at = Math.min(1, progress.get()) * (points.length - 1);
    const from = points[Math.floor(at)];
    const to = points[Math.ceil(at)];
    const share = at - Math.floor(at);
    return {
      cx: from.x + (to.x - from.x) * share,
      cy: from.y + (to.y - from.y) * share,
      opacity: interpolate(progress.get(), [1, 1.4], [1, 0], "clamp"),
    };
  });

  return (
    <>
      <Path {...INK} d={path} stroke={color} />
      <Circle cx={points[0].x} cy={points[0].y} r={3.6} fill={dotColor} />
      <AnimatedCircle r={3} fill={dotColor} animatedProps={runner} />
    </>
  );
}
