import type { LucideIcon } from "lucide-react-native";
import { ActivityIndicator, Pressable } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { useStonesColors } from "./stones-colors";

type PadButtonProps = {
  testID: string;
  label: string;
  icon?: LucideIcon;
  variant?: "solid" | "quiet";
  isBusy?: boolean;
  disabled?: boolean;
  className?: string;
  onPress: () => void;
};

export function PadButton({
  testID,
  label,
  icon,
  variant = "solid",
  isBusy = false,
  disabled = false,
  className,
  onPress,
}: PadButtonProps) {
  const colors = useStonesColors();
  const isSolid = variant === "solid";
  const color = isSolid ? colors.onAction : colors.ink;
  return (
    <Pressable
      role="button"
      testID={testID}
      aria-disabled={disabled}
      disabled={disabled || isBusy}
      onPress={onPress}
      className={cn(
        "min-h-13 flex-row items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-2 active:opacity-80",
        disabled && "opacity-40",
        className,
      )}
      style={{
        backgroundColor: isSolid ? colors.action : colors.slot,
        borderBottomColor: isSolid ? colors.actionEdge : colors.panelEdge,
      }}
    >
      {isBusy ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        icon && <Icon as={icon} size={18} color={color} />
      )}
      <Text
        maxFontSizeMultiplier={1.4}
        className="shrink text-center text-[15px] font-black"
        style={{ color }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
