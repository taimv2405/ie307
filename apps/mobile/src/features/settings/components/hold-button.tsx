// Lucian UX/UI Prompt #003 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#003

import { Trash2 } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const HOLD_MS = 1_200;
const RELEASE_MS = 300;

type HoldButtonProps = {
  label: string;
  holdingLabel: string;
  disabled?: boolean;
  testID?: string;
  onDone: () => void;
};

/** Only acts once it was held long enough for the red to fill it. */
export function HoldButton({
  label,
  holdingLabel,
  disabled = false,
  testID,
  onDone,
}: HoldButtonProps) {
  const ms = useMotionMs();
  const [isHeld, setIsHeld] = useState(false);
  const [width, setWidth] = useState(0);
  const isHolding = isHeld && !disabled;

  useEffect(() => {
    if (!isHolding) return;
    const timer = setTimeout(() => {
      setIsHeld(false);
      onDone();
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [isHolding, onDone]);

  const renderLabel = (isOnRed: boolean) => {
    const color = isOnRed ? "text-white" : "text-destructive";
    return (
      <View className="h-full flex-row items-center justify-center gap-2 px-4">
        <Icon as={Trash2} size={19} className={color} />
        <Text className={cn("font-extrabold", color)}>
          {isHolding ? holdingLabel : label}
        </Text>
      </View>
    );
  };

  return (
    <Animated.View
      style={{
        transform: [{ scale: isHolding ? 0.97 : 1 }],
        transitionProperty: "transform",
        transitionDuration: ms(400),
        transitionTimingFunction: LUCIAN_SPRING,
      }}
    >
      <Pressable
        role="button"
        testID={testID}
        aria-label={label}
        disabled={disabled}
        onPressIn={() => setIsHeld(true)}
        onPressOut={() => setIsHeld(false)}
        // Screen readers can not hold a button; there it asks for a double tap.
        accessibilityActions={[{ name: "activate" }]}
        onAccessibilityAction={onDone}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        className={cn(
          "h-14 overflow-hidden rounded-2xl border-2 border-destructive bg-destructive-container",
          disabled && "opacity-50",
        )}
      >
        {renderLabel(false)}
        <Animated.View
          aria-hidden
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            overflow: "hidden",
            width: isHolding ? width : 0,
            // Shows how much longer to hold, so it also runs with less motion.
            transitionProperty: "width",
            transitionDuration: isHolding ? HOLD_MS : RELEASE_MS,
            transitionTimingFunction: isHolding ? "linear" : LUCIAN_EASE,
          }}
        >
          <View className="flex-1 bg-destructive" style={{ width }}>
            {renderLabel(true)}
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
