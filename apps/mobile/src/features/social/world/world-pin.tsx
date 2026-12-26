import type { CityId, ProfileLook } from "@ie307/contracts";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { Point } from "./projection";

export type WorldPerson = {
  name: string;
  avatarUrl: string | null;
  look: ProfileLook | null;
  city: CityId | null;
};

const POP = cubicBezier(0.3, 1.6, 0.5, 1);

const TONES = {
  plain: { ring: "bg-card", label: "bg-card", text: "text-foreground" },
  mine: {
    ring: "bg-primary",
    label: "bg-primary",
    text: "text-primary-foreground",
  },
  found: {
    ring: "bg-success",
    label: "bg-success",
    text: "text-white dark:text-black",
  },
  offered: {
    ring: "bg-warm",
    label: "bg-warm",
    text: "text-white dark:text-black",
  },
} as const;

type AvatarPinProps = {
  person: WorldPerson;
  size: number;
  label: string | null;
  tone?: keyof typeof TONES;
  /** How many more people are at this place. */
  more?: number;
  isFaded?: boolean;
  isOnline?: boolean;
  animated?: boolean;
};

/** An avatar with a name below it, around the point that it is put in. */
export function AvatarPin({
  person,
  size,
  label,
  tone = "plain",
  more = 0,
  isFaded = false,
  isOnline = false,
  animated = false,
}: AvatarPinProps) {
  const ms = useMotionMs();
  const { ring, label: labelStyle, text } = TONES[tone];

  return (
    <Animated.View
      style={[
        centered(size),
        {
          opacity: isFaded ? 0.5 : 1,
          transform: [{ scale: isFaded ? 0.8 : 1 }],
          transitionProperty: ["opacity", "transform"],
          transitionDuration: ms(260),
          transitionTimingFunction: POP,
        },
      ]}
    >
      <View className={cn("absolute -inset-[3px] rounded-full", ring)} />
      <UserAvatar {...person} size={size} animated={animated} />
      {isOnline && (
        <View className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-card bg-success" />
      )}
      {more > 0 && (
        <View className="absolute -right-3 -top-2 h-[22px] min-w-[22px] items-center justify-center rounded-full border-2 border-card bg-foreground px-1">
          <Text
            maxFontSizeMultiplier={1.1}
            className="text-[11px] font-black leading-[14px] text-background"
          >
            +{more}
          </Text>
        </View>
      )}
      {label !== null && (
        <View
          className="absolute items-center"
          style={{ top: size + 2, left: -60, right: -60 }}
        >
          <View className={cn("rounded-full px-2 py-0.5", labelStyle)}>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              className={cn("text-[11px] font-extrabold leading-[15px]", text)}
            >
              {label}
            </Text>
          </View>
        </View>
      )}
    </Animated.View>
  );
}

/** Puts its children around a point measured from the middle of the world. */
export function At({ x, y, children }: Point & { children: ReactNode }) {
  return (
    <View
      style={[
        styles.point,
        { transform: [{ translateX: x }, { translateY: y }] },
      ]}
    >
      {children}
    </View>
  );
}

/** Something of this size around the point it is in. */
export function centered(size: number) {
  return {
    position: "absolute",
    left: -size / 2,
    top: -size / 2,
    width: size,
    height: size,
  } as const;
}

const styles = StyleSheet.create({
  point: { position: "absolute", left: 0, top: 0, width: 0, height: 0 },
});
