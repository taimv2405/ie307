import { Lock } from "lucide-react-native";
import type { ReactNode } from "react";
import { Platform, Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ChoiceTileProps = {
  /** A checkbox where several can be picked. */
  role?: "radio" | "checkbox";
  /** Read out, and shown below the picture unless `isLabelHidden`. */
  label: string;
  isLabelHidden?: boolean;
  selected: boolean;
  /** For something still to be won: read out instead of `label`. */
  lockedLabel?: string;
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
  lockedLabel,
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
      aria-label={lockedLabel ?? label}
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
        {lockedLabel && (
          <View className="absolute inset-0 items-center justify-center bg-black/35">
            <View className="h-7 w-7 items-center justify-center rounded-full bg-white">
              <Icon as={Lock} size={14} strokeWidth={2.8} color="#172840" />
            </View>
          </View>
        )}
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
