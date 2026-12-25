// Lucian UX/UI Prompt #013 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#013

import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { usePressed } from "@/hooks/use-pressed";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const TRACK_WIDTH = 56;
const KNOB = 24;
const STRETCHED = 32;
const INSET = 4;

type AppSwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  testID?: string;
};

/** A switch whose knob stretches while it is held down. */
export function AppSwitch({
  checked,
  onChange,
  label,
  testID,
}: AppSwitchProps) {
  const ms = useMotionMs();
  const { pressed, pressHandlers } = usePressed();
  const width = pressed ? STRETCHED : KNOB;

  return (
    <Pressable
      role="switch"
      testID={testID}
      aria-label={label}
      aria-checked={checked}
      hitSlop={8}
      onPress={() => onChange(!checked)}
      {...pressHandlers}
    >
      <View
        style={{ width: TRACK_WIDTH, height: KNOB + INSET * 2 }}
        className={cn("rounded-full", checked ? "bg-primary" : "bg-outline")}
      >
        <Animated.View
          style={{
            position: "absolute",
            top: INSET,
            left: checked ? TRACK_WIDTH - INSET - width : INSET,
            width,
            height: KNOB,
            borderRadius: KNOB / 2,
            backgroundColor: "#fff",
            transitionProperty: ["left", "width"],
            transitionDuration: [ms(420), ms(200)],
            transitionTimingFunction: [LUCIAN_SPRING, LUCIAN_EASE],
          }}
        />
      </View>
    </Pressable>
  );
}
