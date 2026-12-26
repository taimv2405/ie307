// Lucian UX/UI Prompt #477 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#477

import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { useMotionMs } from "@/lib/motion";

const SLIDE = cubicBezier(0.34, 1.35, 0.5, 1);

type TrayTabsProps<Id extends string> = {
  tabs: { id: Id; label: string; icon: ReactNode }[];
  /** Null while no tab applies, such as during a search. */
  value: Id | null;
  onValueChange: (id: Id) => void;
  testIDPrefix: string;
};

/** A row of small icons with a highlight that slides below the chosen one. */
export function TrayTabs<Id extends string>({
  tabs,
  value,
  onValueChange,
  testIDPrefix,
}: TrayTabsProps<Id>) {
  const ms = useMotionMs();
  const step = 100 / tabs.length;
  const position = tabs.findIndex(({ id }) => id === value);

  return (
    <View role="tablist" className="h-9 flex-row">
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          width: `${step}%`,
          left: `${Math.max(0, position) * step}%`,
          opacity: position >= 0 ? 1 : 0,
          transitionProperty: ["left", "opacity"],
          transitionDuration: [ms(450), ms(200)],
          transitionTimingFunction: SLIDE,
        }}
      >
        <View className="flex-1 rounded-xl bg-primary-container" />
      </Animated.View>
      {tabs.map(({ id, label, icon }) => (
        <Pressable
          key={id}
          role="tab"
          testID={`${testIDPrefix}-${id}`}
          aria-selected={id === value}
          aria-label={label}
          onPress={() => onValueChange(id)}
          className="flex-1 items-center justify-center active:opacity-60"
        >
          {icon}
        </Pressable>
      ))}
    </View>
  );
}
