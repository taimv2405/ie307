// The marker follows Lucian UX/UI Prompt #281 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#281

import type { TextToken } from "@ie307/contracts";
import { useRef } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import {
  getTokenText,
  toSentenceItems,
} from "@/components/word-lookup/sentence-items";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const MAX_HEIGHT = 190;
const LINE = "text-xl font-bold leading-7";
const PEN = cubicBezier(0.55, 0.1, 0.3, 1);
const draw = {
  from: { transform: [{ scaleX: 0 }] },
  to: { transform: [{ scaleX: 1 }] },
};

type TappableSentenceProps = {
  tokens: TextToken[];
  selectedStart: number | undefined;
  onSelect: (start: number) => void;
};

/** A message with its readings above the kanji, one word at a time. */
export function TappableSentence({
  tokens,
  selectedStart,
  onSelect,
}: TappableSentenceProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const hasScrolledRef = useRef(false);

  /** In a long message the tapped word can be below the edge. */
  function show(top: number) {
    if (hasScrolledRef.current) return;
    hasScrolledRef.current = true;
    scrollRef.current?.scrollTo({ y: Math.max(0, top - 60), animated: false });
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      ref={scrollRef}
      nestedScrollEnabled
      style={{ maxHeight: MAX_HEIGHT }}
      contentContainerClassName="flex-row flex-wrap items-end gap-y-1"
    >
      {toSentenceItems(tokens).map((item) => {
        if (item.kind === "break") {
          return <View key={item.start} className="h-0 w-full" />;
        }
        if (item.kind === "text") {
          return (
            <Text key={item.start} className={LINE}>
              {item.text}
            </Text>
          );
        }
        const { token, tail } = item;
        const isSelected = token.start === selectedStart;
        return (
          <View
            key={token.start}
            className="max-w-full flex-row items-end"
            onLayout={({ nativeEvent }) => {
              if (isSelected) show(nativeEvent.layout.y);
            }}
          >
            <Word
              token={token}
              isSelected={isSelected}
              onPress={() => onSelect(token.start)}
            />
            {tail !== "" && <Text className={LINE}>{tail}</Text>}
          </View>
        );
      })}
    </ScrollView>
  );
}

type WordProps = {
  token: TextToken;
  isSelected: boolean;
  onPress: () => void;
};

function Word({ token, isSelected, onPress }: WordProps) {
  const ms = useMotionMs();
  const isKnown = token.words.length > 0;

  return (
    <Pressable
      role="button"
      testID={`word-${token.start}`}
      aria-label={getTokenText(token)}
      aria-pressed={isSelected}
      onPress={onPress}
      className={cn(
        "shrink flex-row flex-wrap items-end rounded-lg px-0.5 active:opacity-60",
        Platform.select({
          web: "outline-none hover:bg-word-unknown/40 focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      {isSelected && (
        <Animated.View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 1,
            height: 21,
            transformOrigin: "left",
            animationName: draw,
            animationDuration: ms(380),
            animationTimingFunction: PEN,
            animationFillMode: "both",
          }}
        >
          <View className="flex-1 rounded-md bg-word-unknown" />
        </Animated.View>
      )}
      {token.pieces.map(({ text, reading }, index) => (
        <View key={index} className="shrink items-center">
          {reading && (
            <Text
              allowFontScaling={false}
              className="text-[10px] font-bold leading-3 text-muted-foreground"
            >
              {reading}
            </Text>
          )}
          <Text className={cn(LINE, !isKnown && "text-muted-foreground")}>
            {text}
          </Text>
        </View>
      ))}
    </Pressable>
  );
}
