// Lucian UX/UI Prompt #052 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#052

import type { Stone } from "@ie307/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { Dust } from "./dust";
import { useStonesColors } from "./stones-colors";

const FLIP_MS = 750;
const CORNERS = [
  [16, 10, 14, 9],
  [9, 15, 10, 16],
  [13, 9, 17, 11],
  [10, 17, 9, 13],
  [15, 11, 12, 10],
];
const CRACKS = [
  "M84 0 L78 11 L86 19 L80 30",
  "M0 34 L12 31 L17 38 L27 36",
  "M100 14 L88 19 L84 28 L74 30",
  "M62 50 L66 40 L60 33",
  "M0 10 L10 15 L13 24",
];

export type StoneSlabProps = {
  testID: string;
  stone: Stone;
  index: number;
  isFalse: boolean;
  isLatest: boolean;
  canTurn: boolean;
  isPending: boolean;
  onPress: () => void;
};

export function StoneSlab({
  testID,
  stone: { kanji, syllable, reading },
  index,
  isFalse,
  isLatest,
  canTurn,
  isPending,
  onPress,
}: StoneSlabProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const colors = useStonesColors();
  const { fontScale } = useWindowDimensions();
  const [wasDown] = useState(reading === null);
  const isUp = reading !== null;
  const [topLeft, topRight, bottomRight, bottomLeft] =
    CORNERS[index % CORNERS.length];
  const shape = {
    borderTopLeftRadius: topLeft,
    borderTopRightRadius: topRight,
    borderBottomRightRadius: bottomRight,
    borderBottomLeftRadius: bottomLeft,
  };
  const turnTo = (degrees: number) => ({
    transform: [{ perspective: 700 }, { rotateX: `${degrees}deg` }],
    transitionProperty: "transform" as const,
    transitionDuration: ms(FLIP_MS),
    transitionTimingFunction: LUCIAN_SPRING,
    backfaceVisibility: "hidden" as const,
  });

  return (
    <Pressable
      role="button"
      testID={testID}
      aria-label={
        isUp
          ? t("games.stones.stone.up", { kanji, syllable, reading })
          : t("games.stones.stone.down", { kanji, syllable })
      }
      disabled={!isUp && (!canTurn || isPending)}
      onPress={onPress}
      className="flex-1 active:opacity-80"
      style={{
        minHeight: fontScale > 1 ? 42 : 38,
        maxHeight: 66,
        opacity: isPending ? 0.7 : 1,
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, turnTo(isUp ? 180 : 0)]}>
        <View
          className="flex-1 flex-row items-center justify-center gap-2 overflow-hidden border-b-4 border-t"
          style={[
            shape,
            {
              backgroundColor: colors.stone,
              borderTopColor: colors.stoneTop,
              borderBottomColor: colors.stoneEdge,
            },
          ]}
        >
          <Svg
            aria-hidden
            width="100%"
            height="100%"
            viewBox="0 0 100 50"
            preserveAspectRatio="none"
            style={StyleSheet.absoluteFill}
          >
            <Path
              d={CRACKS[index % CRACKS.length]}
              stroke={colors.crack}
              strokeWidth={1.4}
              fill="none"
              opacity={0.55}
            />
            {[14, 37, 58, 91].map((x, at) => (
              <Circle
                key={x}
                cx={x}
                cy={(at * 17 + index * 11) % 46}
                r={0.9 + (at % 2) * 0.6}
                fill={colors.crack}
                opacity={0.4}
              />
            ))}
          </Svg>
          <Text
            allowFontScaling={false}
            className="font-black"
            style={{
              color: colors.carved,
              fontSize: 26,
              lineHeight: 34,
              textShadowColor: colors.carvedLight,
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 0.5,
            }}
          >
            {kanji}
          </Text>
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.15}
            className="text-[13px] font-extrabold uppercase"
            style={{ color: colors.carved }}
          >
            {syllable}
          </Text>
        </View>
      </Animated.View>

      <Animated.View
        style={[StyleSheet.absoluteFill, turnTo(isUp ? 360 : 180)]}
      >
        <View
          className="flex-1 flex-row items-center justify-center gap-2 border-2 px-1"
          style={[
            shape,
            {
              backgroundColor: colors.slab,
              borderColor: isFalse
                ? colors.bad
                : isLatest
                  ? colors.glow
                  : colors.slabEdge,
              borderStyle: isFalse ? "dashed" : "solid",
              borderWidth: isLatest ? 3 : 2,
            },
          ]}
        >
          <Text
            allowFontScaling={false}
            className="font-black"
            style={{ color: colors.ink, fontSize: 24, lineHeight: 32 }}
          >
            {kanji}
          </Text>
          <View className="shrink">
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.1}
              className="text-[15px] font-black leading-[19px]"
              style={{
                color: isFalse ? colors.bad : colors.reading,
                textDecorationLine: isFalse ? "line-through" : "none",
              }}
            >
              {reading ?? ""}
            </Text>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.1}
              className="text-[10.5px] font-extrabold uppercase leading-[14px]"
              style={{ color: colors.inkSoft }}
            >
              {syllable}
            </Text>
          </View>
        </View>
      </Animated.View>
      {wasDown && isUp && <Dust />}
    </Pressable>
  );
}
