// Lucian UX/UI Prompt #362 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#362
import { useEffect, useRef } from "react";
import { type FlatList, StyleSheet, View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Text } from "@/components/ui/text";

import { homeIndex, LOOP_COPIES, loopValue } from "./wheel-loop";

// Sizes and the bend of the rows follow Lucian #362, the rolling drum.
export const WHEEL_ROW_HEIGHT = 36;
export const WHEEL_HEIGHT = 216;
const WHEEL_PADDING = (WHEEL_HEIGHT - WHEEL_ROW_HEIGHT) / 2;
const PERSPECTIVE = 300;

// The wheel counts as stopped once it has not moved for this long.
const SETTLE_MS = 120;

const pad = (value: number) => String(value).padStart(2, "0");

type WheelPickerProps = {
  /** The wheel shows 0 to count - 1 and loops round. */
  count: number;
  value: number;
  onChange: (value: number) => void;
  label: string;
  format?: (value: number) => string;
  disabled?: boolean;
  testID?: string;
};

/** A scrolling wheel like the one in the iPhone alarm clock. */
export function WheelPicker({
  count,
  value,
  onChange,
  label,
  format = pad,
  disabled = false,
  testID,
}: WheelPickerProps) {
  const listRef = useRef<FlatList<number>>(null);
  const scrollY = useSharedValue(homeIndex(value, count) * WHEEL_ROW_HEIGHT);
  const shown = useRef(value);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latestOnChange = useRef(onChange);
  const rows = Array.from({ length: count * LOOP_COPIES }, (_, i) =>
    loopValue(i, count),
  );

  useEffect(() => {
    latestOnChange.current = onChange;
  });

  useEffect(() => () => clearTimeout(settleTimer.current), []);

  // Follows a value set from outside, such as the accessibility actions.
  useEffect(() => {
    if (value === shown.current) return;
    shown.current = value;
    listRef.current?.scrollToOffset({
      offset: homeIndex(value, count) * WHEEL_ROW_HEIGHT,
      animated: false,
    });
  }, [value, count]);

  function settle(offset: number) {
    const index = Math.round(offset / WHEEL_ROW_HEIGHT);
    const aligned = index * WHEEL_ROW_HEIGHT;
    if (Math.abs(offset - aligned) > 1) {
      // The web does not snap to rows, so the wheel lines itself up.
      listRef.current?.scrollToOffset({ offset: aligned, animated: true });
      return;
    }
    const next = loopValue(index, count);
    const home = homeIndex(next, count);
    if (index !== home) {
      // The middle copy looks the same, so the jump cannot be seen.
      listRef.current?.scrollToOffset({
        offset: home * WHEEL_ROW_HEIGHT,
        animated: false,
      });
    }
    if (next !== shown.current) {
      shown.current = next;
      latestOnChange.current(next);
    }
  }

  function scrolled(offset: number) {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => settle(offset), SETTLE_MS);
  }

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
      scheduleOnRN(scrolled, event.contentOffset.y);
    },
  });

  function step(direction: 1 | -1) {
    onChange(loopValue(value + direction, count));
  }

  return (
    <View
      accessible
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={value}
      aria-valuetext={format(value)}
      aria-disabled={disabled}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) => {
        if (disabled) return;
        step(event.nativeEvent.actionName === "increment" ? 1 : -1);
      }}
      testID={testID}
      style={styles.wheel}
    >
      <Animated.FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(_, index) => String(index)}
        renderItem={({ item, index }) => (
          <WheelRow index={index} text={format(item)} scrollY={scrollY} />
        )}
        getItemLayout={(_, index) => ({
          length: WHEEL_ROW_HEIGHT,
          offset: WHEEL_ROW_HEIGHT * index,
          index,
        })}
        initialScrollIndex={homeIndex(value, count)}
        initialNumToRender={Math.ceil(WHEEL_HEIGHT / WHEEL_ROW_HEIGHT) + 4}
        windowSize={5}
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToInterval={WHEEL_ROW_HEIGHT}
        decelerationRate="fast"
        scrollEnabled={!disabled}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      />
    </View>
  );
}

type WheelRowProps = {
  index: number;
  text: string;
  scrollY: SharedValue<number>;
};

function WheelRow({ index, text, scrollY }: WheelRowProps) {
  const style = useAnimatedStyle(() => {
    // Rows from the middle line: below it is positive, above it negative.
    const distance =
      (index * WHEEL_ROW_HEIGHT - scrollY.value) / WHEEL_ROW_HEIGHT;
    const away = Math.abs(distance);
    const tilt = Math.max(-80, Math.min(80, distance * 22));
    // React Native has no CSS mask: this is the fade of #362's mask,
    // clear at the edges and solid from 30% to 70%, taken at the row.
    const center = WHEEL_HEIGHT / 2 + distance * WHEEL_ROW_HEIGHT;
    const edge = WHEEL_HEIGHT * 0.3;
    const mask = Math.max(
      0,
      Math.min(1, center / edge, (WHEEL_HEIGHT - center) / edge),
    );
    return {
      opacity: Math.max(0.15, 1 - away * 0.28) * mask,
      transform: [
        { perspective: PERSPECTIVE },
        { rotateX: `${-tilt}deg` },
        // React Native has no translateZ: this is how far it shrinks a row
        // pushed back 4px a step under the same perspective.
        { scale: PERSPECTIVE / (PERSPECTIVE + away * 4) },
      ],
    };
  });

  return (
    <Animated.View style={[styles.row, style]}>
      <Text className="text-[22px] font-extrabold" style={styles.digits}>
        {text}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wheel: {
    height: WHEEL_HEIGHT,
    width: 76,
    borderRadius: 12,
    overflow: "hidden",
  },
  content: {
    paddingVertical: WHEEL_PADDING,
  },
  row: {
    height: WHEEL_ROW_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  digits: {
    fontVariant: ["tabular-nums"],
  },
});
