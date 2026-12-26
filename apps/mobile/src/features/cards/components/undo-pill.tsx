// Lucian UX/UI Prompt #470 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#470

import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeOutDown,
  ReduceMotion,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { Text } from "@/components/ui/text";
import { useSecondsLeft } from "@/lib/games/use-seconds-left";
import { useAppColors } from "@/lib/theme/app-theme";

const SIZE = 26;
const STROKE = 2.6;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type UndoPillProps = {
  message: string;
  endsAt: number;
  totalMs: number;
  onUndo: () => void;
};

/** Give it a key for each removal, or the ring does not start over. */
export function UndoPill({ message, endsAt, totalMs, onUndo }: UndoPillProps) {
  const { t } = useTranslation();
  const colors = useAppColors();
  const secondsLeft = useSecondsLeft(endsAt);
  const elapsed = useSharedValue(0);

  useEffect(() => {
    elapsed.set(
      // The ring is a clock here, not decoration.
      withTiming(1, {
        duration: totalMs,
        easing: Easing.linear,
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [elapsed, totalMs]);
  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: LENGTH * elapsed.get(),
  }));

  return (
    <Animated.View
      entering={FadeInDown.duration(260)}
      exiting={FadeOutDown.duration(180)}
      style={{ position: "absolute", left: 16, right: 16, bottom: 20 }}
      pointerEvents="box-none"
    >
      <View
        role="status"
        aria-live="polite"
        className="max-w-full flex-row items-center gap-2 self-center rounded-full bg-foreground py-1.5 pl-5 pr-1.5"
      >
        <Text numberOfLines={1} className="shrink font-bold text-background">
          {message}
        </Text>
        <Pressable
          role="button"
          testID="cards-undo"
          onPress={onUndo}
          className="min-h-11 flex-row items-center gap-2 rounded-full bg-background/15 px-3 active:opacity-70"
        >
          <View
            aria-hidden
            style={{ width: SIZE, height: SIZE }}
            className="items-center justify-center"
          >
            <Svg
              width={SIZE}
              height={SIZE}
              style={{
                position: "absolute",
                transform: [{ rotate: "-90deg" }],
              }}
            >
              <AnimatedCircle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                strokeWidth={STROKE}
                strokeLinecap="round"
                strokeDasharray={LENGTH}
                animatedProps={ringProps}
                stroke={colors.background}
                fill="none"
              />
            </Svg>
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className="text-xs font-black text-background"
              maxFontSizeMultiplier={1}
            >
              {secondsLeft}
            </Text>
          </View>
          <Text className="font-extrabold text-background">
            {t("cards.undo")}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}
