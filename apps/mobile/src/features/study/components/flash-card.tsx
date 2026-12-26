// Lucian UX/UI Prompt #053 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#053

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Repeat,
  Undo2,
} from "lucide-react-native";
import { useState } from "react";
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
import type { AppLanguage } from "@/lib/i18n";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { ExampleSentence, ExampleWords } from "./examples";
import type { StudyItem } from "../data";

/** How far, or how fast, a card must be thrown to count as an answer. */
const THROW_DISTANCE = 96;
const THROW_SPEED = 700;
const SNAP_BACK = { damping: 18, stiffness: 240 };

const rise = {
  from: { opacity: 0, transform: [{ translateY: 14 }, { scale: 0.95 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
/** A card taken back flies in from the side it was thrown to. */
const comeBack = {
  left: {
    from: { transform: [{ translateX: "-120%" }, { rotate: "-14deg" }] },
    to: { transform: [{ translateX: "0%" }, { rotate: "0deg" }] },
  },
  right: {
    from: { transform: [{ translateX: "120%" }, { rotate: "14deg" }] },
    to: { transform: [{ translateX: "0%" }, { rotate: "0deg" }] },
  },
} as const;
const turn = {
  from: { transform: [{ perspective: 900 }, { rotateY: "90deg" }] },
  to: { transform: [{ perspective: 900 }, { rotateY: "0deg" }] },
};

type FlashCardProps = {
  item: StudyItem;
  /** Such as "3 / 10". */
  position: string;
  learned: boolean;
  appLang: AppLanguage;
  /** Set when the card was just taken back: the side it had gone to. */
  cameBackFrom?: "left" | "right";
  onAnswer: (learned: boolean) => void;
  /** Takes back the last answer. Leave out when there is none. */
  onUndo?: () => void;
  onSpeak: (text: string) => void;
};

/**
 * One item to recall: press to turn it over, throw it right when you know it
 * and left to see it again. Give it a new key for every item.
 */
export function FlashCard({
  item,
  position,
  learned,
  appLang,
  cameBackFrom,
  onAnswer,
  onUndo,
  onSpeak,
}: FlashCardProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const ms = useMotionMs();
  const [turns, setTurns] = useState(0);
  const flipped = turns % 2 === 1;
  const x = useSharedValue(0);
  const thrown = useSharedValue(false);
  const throwMs = ms(220);

  function flip() {
    setTurns((count) => count + 1);
  }

  const swipe = usePanGesture({
    // Only a clear sideways drag counts, so the page still scrolls.
    activeOffsetX: [-14, 14],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      "worklet";
      if (!thrown.get()) {
        x.set(event.translationX);
      }
    },
    onDeactivate: (event) => {
      "worklet";
      const { translationX, velocityX } = event;
      const isFling =
        Math.abs(velocityX) > THROW_SPEED && velocityX * translationX > 0;
      if (
        event.canceled ||
        thrown.get() ||
        (Math.abs(translationX) < THROW_DISTANCE && !isFling)
      ) {
        return;
      }
      const direction = Math.sign(translationX);
      thrown.set(true);
      x.set(
        withTiming(direction * width * 1.2, { duration: throwMs }, () => {
          scheduleOnRN(onAnswer, direction > 0);
        }),
      );
    },
    onFinalize: () => {
      "worklet";
      if (!thrown.get()) {
        x.set(withSpring(0, SNAP_BACK));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { rotate: `${interpolate(x.get(), [-width, width], [-14, 14])}deg` },
    ],
  }));
  const learnedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [20, THROW_DISTANCE], [0, 1], "clamp"),
  }));
  const againStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [-THROW_DISTANCE, -20], [1, 0], "clamp"),
  }));

  return (
    <View className="gap-2">
      <View className="min-h-6 flex-row items-center justify-between gap-1.5 px-1.5">
        <View className="flex-1 flex-row items-center gap-1.5">
          <Icon as={ArrowLeft} size={16} className="text-warm" />
          <Text className="text-sm font-extrabold text-warm">
            {t("study.again")}
          </Text>
        </View>
        {onUndo && (
          // Taller than the row it sits in, to be easy to hit.
          <Pressable
            role="button"
            testID="study-undo"
            onPress={onUndo}
            className="-my-2.5 h-11 justify-center active:opacity-70"
          >
            <View className="h-6 flex-row items-center gap-1 rounded-full bg-primary-container px-2">
              <Icon
                as={Undo2}
                size={14}
                strokeWidth={3}
                className="text-primary-container-foreground"
              />
              <Text
                maxFontSizeMultiplier={1.2}
                className="text-xs font-extrabold text-primary-container-foreground"
              >
                {t("study.undo")}
              </Text>
            </View>
          </Pressable>
        )}
        <Text className="text-sm font-extrabold text-muted-foreground">
          {position}
        </Text>
        <View className="flex-1 flex-row items-center justify-end gap-1.5">
          <Text className="text-sm font-extrabold text-success">
            {t("study.learned")}
          </Text>
          <Icon as={ArrowRight} size={16} className="text-success" />
        </View>
      </View>

      <View className="pb-3">
        {/* The next cards, waiting underneath. */}
        <View className="absolute bottom-0 left-5 right-5 h-16 rounded-3xl bg-primary-container" />
        <View className="absolute bottom-3 left-0 right-0 top-0 rounded-[28px] border-2 border-outline bg-card" />
        <Animated.View
          style={{
            animationName: cameBackFrom ? comeBack[cameBackFrom] : rise,
            animationDuration: ms(320),
            animationTimingFunction: cameBackFrom ? LUCIAN_EASE : LUCIAN_SPRING,
          }}
        >
          <GestureDetector gesture={swipe} touchAction="pan-y">
            <Animated.View style={cardStyle}>
              <Animated.View
                key={turns}
                style={{
                  animationName: turns > 0 ? turn : undefined,
                  animationDuration: ms(260),
                  animationTimingFunction: LUCIAN_EASE,
                }}
              >
                <Pressable
                  testID="study-card"
                  // Once turned over, its texts must be reachable one by one.
                  accessible={!flipped}
                  role={flipped ? undefined : "button"}
                  aria-label={getFront(item)}
                  accessibilityHint={t("study.tapToFlip")}
                  onPress={flip}
                  className="min-h-[320px] rounded-[28px] border-2 border-b-4 border-outline bg-card p-4"
                >
                  {flipped ? (
                    <Back
                      item={item}
                      appLang={appLang}
                      onFlip={flip}
                      onSpeak={onSpeak}
                    />
                  ) : (
                    <Front item={item} learned={learned} />
                  )}
                </Pressable>
              </Animated.View>
              <Animated.View
                style={[
                  {
                    position: "absolute",
                    top: 20,
                    left: 20,
                    pointerEvents: "none",
                  },
                  learnedStyle,
                ]}
              >
                <Stamp label={t("study.learned")} learned />
              </Animated.View>
              <Animated.View
                style={[
                  {
                    position: "absolute",
                    top: 20,
                    right: 20,
                    pointerEvents: "none",
                  },
                  againStyle,
                ]}
              >
                <Stamp label={t("study.again")} />
              </Animated.View>
            </Animated.View>
          </GestureDetector>
        </Animated.View>
      </View>
    </View>
  );
}

function getFront(item: StudyItem) {
  if ("character" in item) return item.character;
  return "word" in item ? item.word : item.pattern;
}

function Stamp({ label, learned }: { label: string; learned?: boolean }) {
  return (
    <View
      aria-hidden
      className={cn(
        "rounded-xl border-[3px] px-3 py-1",
        learned
          ? "-rotate-12 border-success bg-success-container"
          : "rotate-12 border-warm bg-warm-container",
      )}
    >
      <Text
        className={cn(
          "text-lg font-black",
          learned ? "text-success" : "text-warm",
        )}
      >
        {label}
      </Text>
    </View>
  );
}

function Front({ item, learned }: { item: StudyItem; learned: boolean }) {
  const { t } = useTranslation();
  return (
    <View className="flex-1 items-center justify-between">
      <View className="h-7 self-end">
        {learned && (
          <View className="flex-row items-center gap-1 rounded-full bg-success-container px-3 py-1">
            <Icon
              as={Check}
              size={13}
              strokeWidth={3}
              className="text-success"
            />
            <Text className="text-xs font-extrabold text-success">
              {t("study.learned")}
            </Text>
          </View>
        )}
      </View>
      <Text
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.2}
        numberOfLines={"pattern" in item ? 2 : 1}
        className={cn(
          "text-center font-black",
          "character" in item
            ? "text-[128px] leading-[160px]"
            : "word" in item
              ? "text-6xl leading-[84px]"
              : "text-3xl leading-[48px]",
        )}
      >
        {getFront(item)}
      </Text>
      <View className="flex-row items-center gap-2">
        <Icon as={Repeat} size={16} className="text-muted-foreground" />
        <Text className="text-sm font-extrabold text-muted-foreground">
          {t("study.tapToFlip")}
        </Text>
      </View>
    </View>
  );
}

function Back({
  item,
  appLang,
  onFlip,
  onSpeak,
}: {
  item: StudyItem;
  appLang: AppLanguage;
  onFlip: () => void;
  onSpeak: (text: string) => void;
}) {
  const { t } = useTranslation();
  const meaning = appLang === "vi" ? item.meaningVi : item.meaningEn;
  const isKanji = "character" in item;
  const above = isKanji
    ? item.hanViet
    : "word" in item
      ? `${item.word} · ${item.reading}`
      : item.pattern;

  return (
    <View className="flex-1 justify-between gap-3">
      <View className="flex-row items-start gap-3">
        {isKanji && (
          <View className="h-16 w-16 items-center justify-center rounded-2xl bg-primary-container">
            <Text
              allowFontScaling={false}
              className="text-4xl font-black leading-[52px] text-primary-container-foreground"
            >
              {item.character}
            </Text>
          </View>
        )}
        <View className="min-h-16 min-w-0 flex-1 justify-center gap-0.5">
          <Text className="font-extrabold text-primary">{above}</Text>
          <Text className="text-xl font-black">{meaning}</Text>
        </View>
        <Pressable
          role="button"
          testID="study-flip-back"
          aria-label={t("study.flipBack")}
          onPress={onFlip}
          className="h-11 w-11 items-center justify-center rounded-full bg-muted active:opacity-70"
        >
          <Icon as={Repeat} size={18} />
        </Pressable>
      </View>

      {isKanji ? (
        <>
          <View className="flex-row gap-2">
            <Reading label={t("study.onyomi")} value={item.onyomi} />
            <Reading label={t("study.kunyomi")} value={item.kunyomi} />
          </View>
          <ExampleWords item={item} appLang={appLang} onSpeak={onSpeak} />
        </>
      ) : (
        <>
          <View className="items-start gap-2">
            <View className="rounded-lg bg-primary-container px-2.5 py-1">
              <Text className="text-xs font-bold text-primary-container-foreground">
                {"formation" in item
                  ? item.formation
                  : appLang === "vi"
                    ? item.partOfSpeechVi
                    : item.partOfSpeechEn}
              </Text>
            </View>
            {"formation" in item && (
              <Text className="text-sm text-muted-foreground">
                {appLang === "vi" ? item.noteVi : item.noteEn}
              </Text>
            )}
          </View>
          <ExampleSentence item={item} appLang={appLang} onSpeak={onSpeak} />
        </>
      )}
    </View>
  );
}

function Reading({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 rounded-xl bg-background px-3 py-2">
      <Text className="text-xs font-bold text-muted-foreground">{label}</Text>
      <Text className="font-extrabold">{value}</Text>
    </View>
  );
}
