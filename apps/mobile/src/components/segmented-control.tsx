// Lucian UX/UI Prompt #416 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#416

import { useState } from "react";
import { Pressable, View, type ViewStyle } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const JELLY = cubicBezier(0.3, 1.25, 0.45, 1);

type SegmentedControlProps<T extends string> = {
  label: string;
  value: T;
  /** `label` is the short text on the segment, `name` is read out in full. */
  options: readonly { value: T; label: string; name: string }[];
  onValueChange: (value: T) => void;
  disabled?: boolean;
  /** The size of the whole control. */
  style: ViewStyle;
};

/** Shows every option at once; the thumb stretches towards the picked one. */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onValueChange,
  disabled = false,
  style,
}: SegmentedControlProps<T>) {
  const ms = useMotionMs();
  const [forward, setForward] = useState(true);
  const index = options.findIndex((option) => option.value === value);
  const step = 100 / options.length;

  return (
    <View
      role="radiogroup"
      aria-label={label}
      className={cn(
        "flex-row rounded-full bg-primary-container",
        disabled && "opacity-60",
      )}
      style={style}
    >
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${index * step}%`,
          right: `${(options.length - 1 - index) * step}%`,
          // The leading edge moves first and the trailing edge catches up.
          transitionProperty: ["left", "right"],
          transitionDuration: forward ? [ms(620), ms(380)] : [ms(380), ms(620)],
          transitionTimingFunction: JELLY,
        }}
      >
        <View className="m-1 flex-1 rounded-full bg-card shadow-sm shadow-black/10" />
      </Animated.View>
      {options.map((option, optionIndex) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            disabled={disabled}
            aria-checked={selected}
            aria-label={option.name}
            testID={`segment-${option.value}`}
            className="flex-1 items-center justify-center rounded-full active:opacity-70"
            onPress={() => {
              setForward(optionIndex > index);
              onValueChange(option.value);
            }}
          >
            <Text
              className={cn(
                "font-extrabold",
                selected ? "text-primary" : "text-primary-container-foreground",
              )}
              maxFontSizeMultiplier={1.4}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
