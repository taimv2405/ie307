import { Platform, Pressable, ScrollView } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ChipRowProps<T extends string> = {
  label: string;
  value: T | null;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
};

export function ChipRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: ChipRowProps<T>) {
  return (
    <ScrollView
      horizontal
      role="tablist"
      aria-label={label}
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-2 px-4"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="tab"
            aria-selected={selected}
            testID={`look-chip-${option.value}`}
            onPress={() => onChange(option.value)}
            className={cn(
              "h-10 justify-center rounded-full px-4 active:opacity-75",
              selected ? "bg-primary" : "bg-muted",
              Platform.select({
                web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
              }),
            )}
          >
            <Text
              className={cn(
                "text-sm font-extrabold",
                selected ? "text-primary-foreground" : "text-foreground",
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
