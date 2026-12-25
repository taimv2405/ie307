// Lucian UX/UI Prompt #020 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#020

import { Check } from "lucide-react-native";
import { Platform, Pressable, ScrollView, View } from "react-native";
import Animated from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const SWATCH = 34;
const GAP = 10;

function isLight(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150;
}

type SwatchRowProps = {
  name: string;
  label: string;
  values: readonly string[];
  value: string | null;
  onChange: (value: string) => void;
};

/** The ring glides over to the picked color. */
export function SwatchRow({
  name,
  label,
  values,
  value,
  onChange,
}: SwatchRowProps) {
  const ms = useMotionMs();
  const index = value === null ? -1 : values.indexOf(value);

  return (
    <View className="gap-2">
      <Text className="px-4 text-sm font-extrabold">{label}</Text>
      <ScrollView
        horizontal
        role="radiogroup"
        aria-label={label}
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="px-4 py-1"
      >
        <View className="flex-row" style={{ gap: GAP }}>
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: -4,
              left: -4 + Math.max(index, 0) * (SWATCH + GAP),
              width: SWATCH + 8,
              height: SWATCH + 8,
              opacity: index < 0 ? 0 : 1,
              transitionProperty: ["left", "opacity"],
              transitionDuration: ms(420),
              transitionTimingFunction: LUCIAN_SPRING,
            }}
          >
            <View className="flex-1 rounded-full border-[3px] border-primary" />
          </Animated.View>
          {values.map((color, order) => {
            const selected = order === index;
            return (
              <Pressable
                key={color}
                role="radio"
                aria-checked={selected}
                aria-label={`${label} ${order + 1}`}
                testID={`look-color-${name}-${order}`}
                hitSlop={5}
                onPress={() => onChange(color)}
                className={cn(
                  "items-center justify-center rounded-full border border-black/15 active:opacity-75 dark:border-white/20",
                  Platform.select({
                    web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  }),
                )}
                style={{
                  width: SWATCH,
                  height: SWATCH,
                  backgroundColor: color,
                }}
              >
                {selected && (
                  <Check
                    size={17}
                    strokeWidth={3.2}
                    color={isLight(color) ? "#1f2937" : "#ffffff"}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
