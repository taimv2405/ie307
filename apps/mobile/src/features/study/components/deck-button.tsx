import type { LucideIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type DeckButtonProps = {
  icon: LucideIcon;
  label: string;
  testID: string;
  /** Only for a button that stays on. */
  on?: boolean;
  /** How far one is with it. */
  note?: string;
  onPress: () => void;
};

/** What else can be done with the cards of a deck. */
export function DeckButton({
  icon,
  label,
  testID,
  on,
  note,
  onPress,
}: DeckButtonProps) {
  return (
    <Pressable
      role={on === undefined ? "button" : "switch"}
      testID={testID}
      aria-checked={on}
      aria-label={note ? `${label}, ${note}` : label}
      onPress={onPress}
      className={cn(
        "min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl border-2 px-3 active:opacity-75",
        on ? "border-primary bg-primary-container" : "border-outline bg-card",
      )}
    >
      <Icon
        as={icon}
        size={18}
        strokeWidth={2.5}
        className={on ? "text-primary-container-foreground" : "text-primary"}
      />
      <Text
        className={cn(
          "shrink text-sm font-extrabold",
          on && "text-primary-container-foreground",
        )}
      >
        {label}
      </Text>
      {note && (
        <View className="rounded-full bg-primary-container px-2.5 py-0.5">
          <Text className="text-xs font-extrabold text-primary-container-foreground">
            {note}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
