// The orbiting ornaments follow Lucian UX/UI Prompt #306 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#306

import type { AvatarFrameId } from "@ie307/contracts";
import { Image } from "expo-image";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  type CSSAnimationProperties,
  useReducedMotion,
} from "react-native-reanimated";

import { FRAME_ART } from "./frame-art";
import { FRAME_REACH, FrameRingArt, placeOrnament } from "./frame-ring";
import { type FrameOrnament, FRAMES } from "./frames";

const FRAME_SCALE = (FRAME_REACH * 2) / 100;

const turn = {
  from: { transform: [{ rotate: "0deg" }] },
  to: { transform: [{ rotate: "360deg" }] },
};
const sway = {
  from: { transform: [{ rotate: "-7deg" }] },
  to: { transform: [{ rotate: "7deg" }] },
};

const spinning = (duration: number): CSSAnimationProperties => ({
  animationName: turn,
  animationDuration: duration,
  animationTimingFunction: "linear",
  animationIterationCount: "infinite",
});

type OrnamentProps = {
  ornament: FrameOrnament;
  /** Points per unit; the avatar is 100 units wide. */
  unit: number;
  swayOrder: number | null;
};

function Ornament({ ornament, unit, swayOrder }: OrnamentProps) {
  const { art, angle, size, reach = 52, tilt = 0 } = ornament;
  const middle = placeOrnament(angle, reach);
  const box: ViewStyle = {
    position: "absolute",
    left: (FRAME_REACH + middle.x - size / 2) * unit,
    top: (FRAME_REACH + middle.y - size / 2) * unit,
    width: size * unit,
    height: size * unit,
  };

  return (
    <View style={box}>
      <Animated.View
        style={
          swayOrder !== null && {
            animationName: sway,
            animationDuration: 1700 + (swayOrder % 3) * 350,
            animationDelay: -400 * swayOrder,
            animationTimingFunction: "ease-in-out",
            animationIterationCount: "infinite",
            animationDirection: "alternate",
          }
        }
      >
        <Image
          source={FRAME_ART[art]}
          style={{
            width: size * unit,
            height: size * unit,
            transform: [{ rotate: `${tilt}deg` }],
          }}
          contentFit="contain"
          accessible={false}
        />
      </Animated.View>
    </View>
  );
}

type AvatarFrameProps = {
  frame: AvatarFrameId;
  /** Width of the avatar inside; the frame reaches past it on every side. */
  avatarSize: number;
  animated?: boolean;
};

/** Lies over an avatar without taking up any room in the layout. */
export function AvatarFrame({
  frame,
  avatarSize,
  animated = false,
}: AvatarFrameProps) {
  const reducedMotion = useReducedMotion();
  const { ring, ornaments, extra, motion } = FRAMES[frame];
  const moves = animated && !reducedMotion;
  const size = avatarSize * FRAME_SCALE;
  const inset = (avatarSize - size) / 2;

  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={{
        position: "absolute",
        left: inset,
        top: inset,
        width: size,
        height: size,
      }}
    >
      <Animated.View style={moves && motion === "spinRing" && spinning(6000)}>
        <FrameRingArt ring={ring} size={size} extra={extra} />
      </Animated.View>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          moves && motion === "orbit" && spinning(24_000),
        ]}
      >
        {ornaments.map((ornament, index) => (
          <Ornament
            key={`${ornament.art}-${ornament.angle}`}
            ornament={ornament}
            unit={avatarSize / 100}
            swayOrder={moves && motion !== "orbit" ? index : null}
          />
        ))}
      </Animated.View>
    </View>
  );
}
