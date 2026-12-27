// The orbiting ornaments follow Lucian UX/UI Prompt #306 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#306

import type { AvatarFrameId } from "@ie307/contracts";
import { Image } from "expo-image";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  type CSSAnimationProperties,
  useReducedMotion,
} from "react-native-reanimated";

import { Lights, Train } from "./climb-rings";
import { FRAME_ART } from "./frame-art";
import { FrameRingArt, RingSvg } from "./frame-ring";
import {
  type AvatarFrame as Frame,
  type FrameOrnament,
  FRAMES,
} from "./frames";
import { at, FRAME_REACH } from "./ring-points";

const FRAME_SCALE = (FRAME_REACH * 2) / 100;

const turn = {
  from: { transform: [{ rotate: "0deg" }] },
  to: { transform: [{ rotate: "360deg" }] },
};
const sway = {
  from: { transform: [{ rotate: "-7deg" }] },
  to: { transform: [{ rotate: "7deg" }] },
};

/** Still most of the time, or it would be hard to look at. */
const quake = {
  "0%, 76%, 100%": { transform: [{ translateX: 0 }, { rotate: "0deg" }] },
  "79%, 87%": { transform: [{ translateX: -1.6 }, { rotate: "-2.4deg" }] },
  "83%, 91%": { transform: [{ translateX: 1.6 }, { rotate: "2.4deg" }] },
  "95%": { transform: [{ translateX: -0.8 }, { rotate: "-1deg" }] },
};
const glow = { from: { opacity: 0.35 }, to: { opacity: 1 } };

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
  const middle = at(angle, reach);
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

type MoverProps = {
  mover: NonNullable<Frame["mover"]>;
  size: number;
  moves: boolean;
};

function Mover({ mover, size, moves }: MoverProps) {
  if (mover === "train") {
    return (
      <Animated.View
        style={[StyleSheet.absoluteFill, moves && spinning(14_000)]}
      >
        <RingSvg size={size}>
          <Train />
        </RingSvg>
      </Animated.View>
    );
  }
  return ([0, 1] as const).map((group) => (
    <Animated.View
      key={group}
      style={[
        StyleSheet.absoluteFill,
        moves && {
          animationName: glow,
          animationDuration: 1600,
          animationDelay: -1600 * group,
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDirection: "alternate",
        },
      ]}
    >
      <RingSvg size={size}>
        <Lights group={group} />
      </RingSvg>
    </Animated.View>
  ));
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
  const { ring, ornaments, extra, motion, turn = 6, mover } = FRAMES[frame];
  const moves = animated && !reducedMotion;
  const size = avatarSize * FRAME_SCALE;
  const inset = (avatarSize - size) / 2;

  return (
    <Animated.View
      aria-hidden
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: inset,
          top: inset,
          width: size,
          height: size,
        },
        moves &&
          motion === "quake" && {
            animationName: quake,
            animationDuration: 4200,
            animationTimingFunction: "linear",
            animationIterationCount: "infinite",
          },
      ]}
    >
      <Animated.View
        style={moves && motion === "spinRing" && spinning(turn * 1000)}
      >
        <FrameRingArt ring={ring} size={size} extra={extra} />
      </Animated.View>
      {mover && <Mover mover={mover} size={size} moves={moves} />}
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
    </Animated.View>
  );
}
