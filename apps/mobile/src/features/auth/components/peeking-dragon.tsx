import { Image } from "expo-image";
import type { ReactNode } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import type { DragonMood } from "./dragon-mood";

// The drawings are in assets/icon-source. All of them share one grid, with the
// top edge of the card at y = 0.
const SCALE = 0.238;
const LEFT = -300;
const TOP = -330;

/** Where a drawing sits: left, top, width and height on that grid. */
function place(x: number, y: number, width: number, height: number): ViewStyle {
  return {
    position: "absolute",
    left: (x - LEFT) * SCALE,
    top: (y - TOP) * SCALE,
    width: width * SCALE,
    height: height * SCALE,
  };
}

const move = (x: number, y: number) => ({
  transform: [{ translateX: x * SCALE }, { translateY: y * SCALE }],
});

/** How much room the head needs above the card. */
export const DRAGON_ROOM = 56;

const FAR_ARM = {
  watching: move(-8, 205),
  hiding: move(0, 0),
  peeking: move(-8, 10),
};
const NEAR_ARM = {
  watching: move(30, 205),
  hiding: move(0, 0),
  peeking: move(58, 54),
};
/** How far the arm that reaches for the language button has to come up. */
const REACH = 375 * SCALE;

const rise = {
  from: { transform: [{ translateY: 420 * SCALE }] },
  to: { transform: [{ translateY: 0 }] },
};
const grab = {
  from: { opacity: 0, transform: [{ translateY: 6 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

export type DragonProps = {
  /** Off when it was already there, on the card before this one. */
  rises: boolean;
  /** From 0 to 1 and back while it bumps the language button above it. */
  bump: SharedValue<number>;
};

type MoodProps = DragonProps & { mood: DragonMood };

/** Goes before the card, which hides everything below its top edge. */
export function DragonHead({ mood, rises, bump }: MoodProps) {
  const ms = useMotionMs();

  // It has two arms, so the near one comes down while it reaches up.
  const nearArmStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          bump.value,
          [0, 0.6],
          [0, 205 * SCALE],
          "clamp",
        ),
      },
    ],
  }));
  const reachStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - bump.value) * REACH }],
  }));

  return (
    <View pointerEvents="none" style={styles.stage}>
      <Animated.View
        style={[
          place(-300, -330, 580, 420),
          {
            animationName: rise,
            animationDuration: ms(rises ? 620 : 0),
            animationDelay: ms(rises ? 380 : 0),
            animationTimingFunction: LUCIAN_SPRING,
            animationFillMode: "backwards",
          },
        ]}
      >
        <Picture
          source={require("../../../../assets/images/dragon-peek.png")}
        />
      </Animated.View>
      <Arm box={place(-260, -190, 180, 300)} mood={mood} moods={FAR_ARM}>
        <Picture
          source={require("../../../../assets/images/dragon-arm-far.png")}
        />
      </Arm>
      <Animated.View style={[StyleSheet.absoluteFill, nearArmStyle]}>
        <Arm box={place(-140, -190, 220, 300)} mood={mood} moods={NEAR_ARM}>
          <Picture
            source={require("../../../../assets/images/dragon-arm-near.png")}
          />
        </Arm>
      </Animated.View>
      <Animated.View style={[place(110, -360, 120, 420), reachStyle]}>
        <Picture
          source={require("../../../../assets/images/dragon-arm-bop.png")}
        />
      </Animated.View>
    </View>
  );
}

function Arm({
  box,
  mood,
  moods,
  children,
}: {
  box: ViewStyle;
  mood: DragonMood;
  moods: Record<DragonMood, ViewStyle>;
  children: ReactNode;
}) {
  const ms = useMotionMs();
  const resting = mood === "watching";
  return (
    <Animated.View
      style={[
        box,
        moods[mood],
        {
          transitionProperty: "transform",
          transitionDuration: ms(resting ? 240 : 380),
          // Moving between the two fields should not make it wave.
          transitionDelay: ms(resting ? 120 : 0),
          transitionTimingFunction: resting ? LUCIAN_EASE : LUCIAN_SPRING,
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Goes after the card, holding on to its top edge. */
export function DragonPaws({ mood, rises, bump }: MoodProps) {
  const ms = useMotionMs();
  const letGoStyle = useAnimatedStyle(() => ({
    opacity: interpolate(bump.value, [0, 0.15], [1, 0], "clamp"),
  }));

  return (
    <View pointerEvents="none" style={[styles.stage, styles.overCard]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            animationName: grab,
            animationDuration: ms(rises ? 220 : 0),
            animationDelay: ms(rises ? 220 : 0),
            animationTimingFunction: LUCIAN_EASE,
            animationFillMode: "backwards",
          },
        ]}
      >
        <Paw x={-246} mood={mood} />
        <Animated.View style={[StyleSheet.absoluteFill, letGoStyle]}>
          <Paw x={34} mood={mood} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function Paw({ x, mood }: { x: number; mood: DragonMood }) {
  const ms = useMotionMs();
  const resting = mood === "watching";
  return (
    <Animated.View
      style={[
        place(x, -44, 100, 100),
        {
          opacity: resting ? 1 : 0,
          transitionProperty: "opacity",
          transitionDuration: ms(110),
          transitionDelay: ms(resting ? 300 : 0),
          transitionTimingFunction: LUCIAN_EASE,
        },
      ]}
    >
      <Picture source={require("../../../../assets/images/dragon-paw.png")} />
    </Animated.View>
  );
}

function Picture({ source }: { source: number }) {
  return (
    <Image
      source={source}
      style={styles.picture}
      accessible={false}
      aria-hidden
    />
  );
}

const styles = StyleSheet.create({
  stage: {
    position: "absolute",
    top: TOP * SCALE,
    right: 4,
    width: 580 * SCALE,
    height: 420 * SCALE,
  },
  // Android stacks by elevation, and the card has 8.
  overCard: { elevation: 9 },
  picture: { width: "100%", height: "100%" },
});
