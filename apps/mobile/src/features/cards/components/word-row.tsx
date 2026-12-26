// Lucian UX/UI Prompt #071 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#071

import { Trash2, Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { LearningCard } from "@/lib/learning/types";
import { useMotionMs } from "@/lib/motion";

import { LevelBars } from "./level-bars";

/** How far a row has to be pulled before letting go removes it. */
const REMOVE_AT = 96;
const SNAP_BACK = { damping: 22, stiffness: 260 };

type WordRowProps = {
  card: LearningCard;
  /** When it comes back, left out when the heading above already says it. */
  when?: string;
  onOpen: () => void;
  onPlay: () => void;
  onRemove: () => void;
};

export function WordRow({
  card,
  when,
  onOpen,
  onPlay,
  onRemove,
}: WordRowProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const leaveMs = useMotionMs()(200);
  const pull = useSharedValue(0);
  const isLeaving = useSharedValue(false);

  const swipe = usePanGesture({
    // Only a clear pull to the left counts, so the list still scrolls.
    activeOffsetX: -16,
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      "worklet";
      pull.set(Math.min(0, event.translationX));
    },
    onDeactivate: () => {
      "worklet";
      if (pull.get() > -REMOVE_AT) return;
      isLeaving.set(true);
      pull.set(
        withTiming(-width, { duration: leaveMs }, () => {
          scheduleOnRN(onRemove);
        }),
      );
    },
    onFinalize: () => {
      "worklet";
      if (!isLeaving.get()) pull.set(withSpring(0, SNAP_BACK));
    },
  });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pull.get() }],
  }));
  const layerStyle = useAnimatedStyle(() => ({
    opacity: pull.get() < 0 ? 1 : 0,
  }));
  const trashStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(pull.get(), [-REMOVE_AT, 0], [1.15, 0.6], "clamp") },
    ],
  }));

  function open() {
    // On the web, letting go of a swipe also counts as a click.
    if (pull.get() === 0) onOpen();
  }

  const level = t(`cards.level.${card.status}`, { level: card.stage });

  return (
    <View>
      <Animated.View
        aria-hidden
        style={[{ position: "absolute", inset: 1 }, layerStyle]}
      >
        <View className="flex-1 items-end justify-center rounded-2xl bg-destructive pr-6">
          <Animated.View style={trashStyle}>
            <Icon as={Trash2} size={22} className="text-white" />
          </Animated.View>
        </View>
      </Animated.View>
      <GestureDetector gesture={swipe} touchAction="pan-y" userSelect="auto">
        <Animated.View style={rowStyle}>
          <View className="min-h-[72px] flex-row items-stretch rounded-2xl border-2 border-outline bg-card">
            <Pressable
              role="button"
              aria-label={t("cards.detail.listen", { word: card.headword })}
              testID={`word-play-${card.id}`}
              onPress={onPlay}
              className="w-14 items-center justify-center active:opacity-60"
            >
              <Icon as={Volume2} size={20} className="text-primary" />
            </Pressable>
            <Pressable
              role="button"
              testID={`card-${card.id}`}
              aria-label={[card.headword, card.translation, level, when]
                .filter(Boolean)
                .join(", ")}
              accessibilityActions={[
                { name: "delete", label: t("cards.detail.remove") },
              ]}
              onAccessibilityAction={onRemove}
              onPress={open}
              className="min-w-0 flex-1 flex-row items-center gap-3 py-2.5 pr-4 active:opacity-70"
            >
              <View className="min-w-0 flex-1">
                <View className="flex-row flex-wrap items-baseline gap-x-2">
                  <Text className="text-lg font-extrabold">
                    {card.headword}
                  </Text>
                  {card.pronunciation && (
                    <Text className="text-sm text-muted-foreground">
                      {card.pronunciation}
                    </Text>
                  )}
                </View>
                <Text numberOfLines={2} className="text-[15px] leading-5">
                  {card.translation}
                </Text>
              </View>
              <View className="items-end gap-1.5">
                <LevelBars stage={card.stage} />
                {when && (
                  <Text className="text-xs font-bold text-muted-foreground">
                    {when}
                  </Text>
                )}
              </View>
            </Pressable>
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
