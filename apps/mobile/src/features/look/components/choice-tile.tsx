import type { ReactNode } from "react";
import { Platform, Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ChoiceTileProps = {
  /** A checkbox where several can be picked. */
  role?: "radio" | "checkbox";
  /** Read out, and shown below the picture unless `isLabelHidden`. */
  label: string;
  isLabelHidden?: boolean;
  selected: boolean;
  width: number;
  /** Height of the picture area; square when left out. */
  height?: number;
  testID?: string;
  onPress: () => void;
  children: ReactNode;
};

export function ChoiceTile({
  role = "radio",
  label,
  isLabelHidden = false,
  selected,
  width,
  height = width,
  testID,
  onPress,
  children,
}: ChoiceTileProps) {
  return (
    <Pressable
      role={role}
      aria-checked={selected}
      aria-label={label}
      testID={testID}
      onPress={onPress}
      className={cn(
        "gap-1 rounded-2xl active:opacity-75",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
      style={{ width }}
    >
      <View
        className={cn(
          "items-center justify-center overflow-hidden rounded-2xl border-[3px] bg-muted",
          selected ? "border-primary" : "border-transparent",
        )}
        style={{ height }}
      >
        {children}
      </View>
      {!isLabelHidden && (
        <Text
          numberOfLines={1}
          className={cn(
            "text-center text-[11px] font-bold",
            selected ? "text-primary" : "text-muted-foreground",
          )}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
