// Lucian UX/UI Prompt #255 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#255

import {
  getRallyText,
  type RallyChunk,
  type RallyChunkId,
  type RallySentence,
  type RallyTextPart,
  renderRally,
} from "@ie307/contracts";
import { Volume2 } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const LAND = { damping: 18, stiffness: 240 };
const popIn = {
  from: { opacity: 0, transform: [{ translateY: -26 }, { scale: 0.5 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

const PART_TEXT: Record<RallyTextPart["kind"], string> = {
  modifier: "text-warm",
  noun: "text-card-foreground",
  particle: "text-white",
  verb: "text-primary-foreground",
  plain: "text-card-foreground",
};

export function RallyParts({
  parts,
  isSmall = false,
  isOnVerb = false,
}: {
  parts: RallyTextPart[];
  isSmall?: boolean;
  isOnVerb?: boolean;
}) {
  return (
    <View className="flex-row flex-wrap items-end justify-center">
      {parts.map(({ text, reading, kind }, index) => {
        const color =
          kind === "verb" && !isOnVerb
            ? "text-primary"
            : kind === "plain" && isOnVerb
              ? "text-primary-foreground"
              : PART_TEXT[kind];
        return (
          <View key={index} className="items-center">
            <Text
              maxFontSizeMultiplier={1.2}
              className={cn(
                "font-bold",
                isSmall
                  ? "text-[8px] leading-[11px]"
                  : "text-[10px] leading-[13px]",
                kind === "particle" ? "opacity-0" : color,
              )}
            >
              {reading ?? " "}
            </Text>
            <View
              className={cn(
                kind === "particle" &&
                  "mx-0.5 rounded-lg bg-[#B3202E] px-1 dark:bg-[#D93A4A]",
              )}
            >
              <Text
                maxFontSizeMultiplier={1.2}
                className={cn(
                  "font-black",
                  isSmall ? "text-[15px] leading-5" : "text-[21px] leading-7",
                  color,
                )}
              >
                {text}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

type Box = { x: number; y: number; width: number; height: number };

type SentenceTilesProps = {
  sentence: RallySentence;
  isArriving?: boolean;
  onMove?: (from: RallyChunkId, to: RallyChunkId) => void;
};

export function SentenceTiles({
  sentence,
  isArriving = false,
  onMove,
}: SentenceTilesProps) {
  const { t } = useTranslation();
  const pronounce = usePronunciation();
  const [held, setHeld] = useState<RallyChunkId | null>(null);
  const [over, setOver] = useState<RallyChunkId | null>(null);
  const boxes = useRef(new Map<RallyChunkId, Box>());
  const text = getRallyText(sentence);

  function findOver(id: RallyChunkId, dx: number, dy: number) {
    const box = boxes.current.get(id);
    if (!box) return null;
    const x = box.x + box.width / 2 + dx;
    const y = box.y + box.height / 2 + dy;
    let best: { id: RallyChunkId; distance: number } | null = null;
    for (const other of sentence.order) {
      const place = boxes.current.get(other);
      if (!place) continue;
      const distance =
        Math.max(0, Math.abs(x - place.x - place.width / 2) - place.width / 2) +
        Math.abs(y - place.y - place.height / 2) * 1.6;
      if (!best || distance < best.distance) best = { id: other, distance };
    }
    return best && best.id !== id ? best.id : null;
  }

  function drop(id: RallyChunkId, dx: number, dy: number) {
    const to = findOver(id, dx, dy);
    setOver(null);
    if (to) onMove?.(id, to);
  }

  function press(id: RallyChunkId) {
    if (held === null) setHeld(id);
    else {
      if (held !== id) onMove?.(held, id);
      setHeld(null);
    }
  }

  return (
    <View className="flex-row items-center gap-2">
      <View
        testID="rally-sentence"
        aria-label={text}
        className="min-w-0 flex-1 flex-row flex-wrap items-end justify-center gap-x-1.5 gap-y-2"
      >
        {renderRally(sentence).map((chunk, index) => (
          <Tile
            key={chunk.id}
            chunk={chunk}
            index={index}
            isArriving={isArriving}
            isHeld={held === chunk.id}
            isOver={over === chunk.id}
            onLayout={(box) => {
              if (chunk.id !== "verb") boxes.current.set(chunk.id, box);
            }}
            {...(onMove &&
              chunk.id !== "verb" && {
                onPress: () => press(chunk.id as RallyChunkId),
                onDrag: (dx: number, dy: number) =>
                  setOver(findOver(chunk.id as RallyChunkId, dx, dy)),
                onDrop: (dx: number, dy: number) =>
                  drop(chunk.id as RallyChunkId, dx, dy),
              })}
          />
        ))}
      </View>
      <Pressable
        role="button"
        testID="rally-listen"
        aria-label={t("games.rally.listen")}
        onPress={() => void pronounce(text)}
        className="h-11 w-11 items-center justify-center rounded-full bg-primary-container active:opacity-70"
      >
        <Icon
          as={Volume2}
          size={20}
          className="text-primary-container-foreground"
        />
      </Pressable>
    </View>
  );
}

type TileProps = {
  chunk: RallyChunk;
  index: number;
  isArriving: boolean;
  isHeld: boolean;
  isOver: boolean;
  onLayout: (box: Box) => void;
  onPress?: () => void;
  onDrag?: (dx: number, dy: number) => void;
  onDrop?: (dx: number, dy: number) => void;
};

function Tile({
  chunk: { id, parts },
  index,
  isArriving,
  isHeld,
  isOver,
  onLayout,
  onPress,
  onDrag,
  onDrop,
}: TileProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const isVerb = id === "verb";
  const isNew = parts.some((part) => part.isNew);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const lift = useSharedValue(0);
  const cell = useSharedValue("");

  function drag(x: number, y: number) {
    onDrag?.(x, y);
  }
  function drop(x: number, y: number) {
    onDrop?.(x, y);
  }

  const pan = usePanGesture({
    enabled: !!onDrop,
    minDistance: 8,
    onActivate: () => {
      "worklet";
      lift.set(withSpring(1, LAND));
    },
    onUpdate: (event) => {
      "worklet";
      dx.set(event.translationX);
      dy.set(event.translationY);
      const next = `${Math.round(event.translationX / 12)},${Math.round(event.translationY / 12)}`;
      if (next !== cell.get()) {
        cell.set(next);
        scheduleOnRN(drag, event.translationX, event.translationY);
      }
    },
    onDeactivate: (event) => {
      "worklet";
      scheduleOnRN(drop, event.translationX, event.translationY);
    },
    onFinalize: () => {
      "worklet";
      dx.set(withSpring(0, LAND));
      dy.set(withSpring(0, LAND));
      lift.set(withSpring(0, LAND));
    },
  });
  const style = useAnimatedStyle(() => ({
    zIndex: lift.get() > 0.02 ? 10 : 0,
    transform: [
      { translateX: dx.get() },
      { translateY: dy.get() },
      { rotate: `${lift.get() * 3}deg` },
      { scale: 1 + lift.get() * 0.06 },
    ],
  }));

  return (
    <Animated.View
      style={style}
      onLayout={({ nativeEvent: { layout } }) => onLayout(layout)}
    >
      <Animated.View
        style={{
          animationName: isArriving ? popIn : undefined,
          animationDuration: ms(440),
          animationDelay: ms(420 + index * 70),
          animationTimingFunction: LUCIAN_SPRING,
          animationFillMode: "both",
        }}
      >
        <GestureDetector gesture={pan}>
          <Pressable
            testID={`rally-chunk-${id}`}
            role={onPress ? "button" : undefined}
            disabled={!onPress}
            onPress={onPress}
            aria-label={parts.map(({ text }) => text).join("")}
            aria-selected={isHeld}
            className={cn(
              "rounded-2xl border-2 border-b-4 px-2 pb-1 pt-0.5",
              isVerb
                ? "border-primary-edge bg-primary"
                : "border-outline bg-card",
              isNew && "border-[#F2B93B] dark:border-[#F2B93B]",
              (isHeld || isOver) && "border-primary bg-primary-container",
            )}
          >
            <RallyParts parts={parts} isOnVerb={isVerb} />
            {isNew && (
              <View className="absolute -right-1.5 -top-2 rounded-full bg-[#F2B93B] px-1.5">
                <Text
                  allowFontScaling={false}
                  className="text-[9px] font-black leading-[14px] text-[#4A2412]"
                >
                  {t("games.rally.new")}
                </Text>
              </View>
            )}
          </Pressable>
        </GestureDetector>
      </Animated.View>
    </Animated.View>
  );
}
