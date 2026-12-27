import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import {
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { isStroke, type StrokeVerdict } from "@/lib/kanji/judge-stroke";
import {
  KANJI_SIZE,
  type KanjiStroke,
  type Point,
  spreadPoints,
} from "@/lib/kanji/strokes";
import { useAppColors } from "@/lib/theme/app-theme";

import {
  AnimatedPath,
  FadingStroke,
  Guide,
  INK,
  PlayedStroke,
  SettlingStroke,
} from "./ink";
import type { PlayedTiming } from "./play-timing";

const MIDDLE = KANJI_SIZE / 2;

type WritingPadProps = {
  size: number;
  strokes: readonly KanjiStroke[];
  /** How many of them are written. */
  done: number;
  /** The strokes that are still missing can be seen. */
  isTraced: boolean;
  /** The next stroke shows the way. */
  isGuided: boolean;
  /** Set while the strokes are shown one after the other. */
  played: readonly PlayedTiming[] | null;
  /** Says whether the stroke was right. */
  onStroke: (points: readonly Point[]) => StrokeVerdict;
};

/** The square to write one kanji on. Give it a new key to clear it. */
export function WritingPad({
  size,
  strokes,
  done,
  isTraced,
  isGuided,
  played,
  onStroke,
}: WritingPadProps) {
  const { t } = useTranslation();
  const colors = useAppColors();
  const [last, setLast] = useState<{
    id: number;
    drawn: readonly Point[];
    isRight: boolean;
  } | null>(null);
  const isFinished = done === strokes.length;
  const next = strokes.at(done);

  /** One number after the other: x, y, x, y, and so on. */
  const line = useSharedValue<number[]>([]);
  const lineOpacity = useSharedValue(0);
  const scale = KANJI_SIZE / size;

  function finish(numbers: number[]) {
    const points: Point[] = [];
    for (let i = 0; i < numbers.length; i += 2) {
      points.push({ x: numbers[i], y: numbers[i + 1] });
    }
    if (!isStroke(points)) return;
    setLast({
      id: (last?.id ?? 0) + 1,
      drawn: spreadPoints(points),
      isRight: onStroke(points) === "right",
    });
  }

  const draw = usePanGesture({
    enabled: !isFinished && played === null,
    minDistance: 0,
    maxPointers: 1,
    onBegin: ({ x, y }) => {
      "worklet";
      line.set([x * scale, y * scale]);
      lineOpacity.set(1);
    },
    onUpdate: ({ x, y }) => {
      "worklet";
      line.set([...line.get(), x * scale, y * scale]);
    },
    onFinalize: ({ canceled }) => {
      "worklet";
      // It stays for a moment, until what comes of it can be seen.
      lineOpacity.set(withTiming(0, { duration: 120 }));
      if (!canceled) scheduleOnRN(finish, line.get());
    },
  });

  const lineProps = useAnimatedProps(() => {
    const numbers = line.get();
    let d = "";
    for (let i = 0; i < numbers.length; i += 2) {
      d += `${i === 0 ? "M" : "L"}${numbers[i]} ${numbers[i + 1]}`;
    }
    return { d: d || "M0 0", opacity: lineOpacity.get() };
  });

  const ink = isFinished ? colors.success : colors.foreground;

  return (
    <GestureDetector gesture={draw} touchAction="none">
      <View
        testID="writing-pad"
        collapsable={false}
        role="img"
        aria-label={t("study.writing.pad", {
          done,
          total: strokes.length,
        })}
        className="overflow-hidden rounded-[28px] border-2 border-outline bg-card"
        style={{ width: size, height: size }}
      >
        <Svg
          // The border is part of the square.
          width={size}
          height={size}
          viewBox={`0 0 ${KANJI_SIZE} ${KANJI_SIZE}`}
          style={{
            position: "absolute",
            left: -2,
            top: -2,
            pointerEvents: "none",
          }}
        >
          <Path
            d={`M${MIDDLE} 0V${KANJI_SIZE}M0 ${MIDDLE}H${KANJI_SIZE}`}
            stroke={colors.outline}
            strokeWidth={0.7}
            strokeDasharray={[2.4, 2.4]}
          />
          {(isTraced || played) &&
            strokes
              .slice(played ? 0 : done)
              .map(({ path }) => (
                <Path key={path} {...INK} d={path} stroke={colors.muted} />
              ))}
          {played ? (
            strokes.map((stroke, i) => (
              <PlayedStroke
                key={stroke.path}
                stroke={stroke}
                color={colors.primary}
                {...played[i]}
              />
            ))
          ) : (
            <>
              {strokes
                .slice(0, done)
                .map((stroke, i) =>
                  i === done - 1 && last?.isRight ? (
                    <SettlingStroke
                      key={stroke.path}
                      drawn={last.drawn}
                      stroke={stroke}
                      color={ink}
                    />
                  ) : (
                    <Path
                      key={stroke.path}
                      {...INK}
                      d={stroke.path}
                      stroke={ink}
                    />
                  ),
                )}
              {isGuided && next && (
                <Guide
                  key={`guide-${done}`}
                  stroke={next}
                  color={colors.primaryContainer}
                  dotColor={colors.primary}
                />
              )}
              {last && !last.isRight && (
                <FadingStroke
                  key={last.id}
                  drawn={last.drawn}
                  color={colors.destructive}
                />
              )}
            </>
          )}
          <AnimatedPath
            {...INK}
            stroke={colors.foreground}
            animatedProps={lineProps}
          />
        </Svg>
      </View>
    </GestureDetector>
  );
}
