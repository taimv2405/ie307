import { Image } from "expo-image";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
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

const ARMS = [
  {
    name: "far",
    source: require("../../../../assets/images/dragon-arm-far.png"),
    box: place(-260, -190, 180, 300),
    delay: 50,
    moods: {
      watching: move(-8, 255),
      hiding: move(0, 0),
      peeking: move(-8, 10),
    },
  },
  {
    name: "near",
    source: require("../../../../assets/images/dragon-arm-near.png"),
    box: place(-140, -190, 220, 300),
    delay: 0,
    moods: {
      watching: move(30, 255),
      hiding: move(0, 0),
      peeking: move(58, 54),
    },
  },
] as const;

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
  /** How far the head is moved, for bumping the language button above it. */
  jump: SharedValue<number>;
};

type MoodProps = DragonProps & { mood: DragonMood };

/** Goes before the card, which hides everything below its top edge. */
export function DragonHead({ mood, rises, jump }: MoodProps) {
  const ms = useMotionMs();
  const jumpStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: jump.value }],
  }));
  const resting = mood === "watching";
  return (
    <Animated.View pointerEvents="none" style={[styles.stage, jumpStyle]}>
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
      {ARMS.map((arm) => (
        <Animated.View
          key={arm.name}
          style={[
            arm.box,
            arm.moods[mood],
            {
              transitionProperty: "transform",
              transitionDuration: ms(resting ? 240 : 380),
              // Moving between the two fields should not make it wave.
              transitionDelay: ms(resting ? 120 : arm.delay),
              transitionTimingFunction: resting ? LUCIAN_EASE : LUCIAN_SPRING,
            },
          ]}
        >
          <Picture source={arm.source} />
        </Animated.View>
      ))}
    </Animated.View>
  );
}

/** Goes after the card, holding on to its top edge. */
export function DragonPaws({ mood, rises }: Omit<MoodProps, "jump">) {
  const ms = useMotionMs();
  const resting = mood === "watching";
  return (
    <View pointerEvents="none" style={[styles.stage, styles.overCard]}>
      <Animated.View
        style={[
          place(-300, -50, 580, 100),
          {
            animationName: grab,
            animationDuration: ms(rises ? 220 : 0),
            animationDelay: ms(rises ? 220 : 0),
            animationTimingFunction: LUCIAN_EASE,
            animationFillMode: "backwards",
          },
        ]}
      >
        <Animated.View
          style={[
            styles.picture,
            {
              opacity: resting ? 1 : 0,
              transitionProperty: "opacity",
              transitionDuration: ms(110),
              transitionDelay: ms(resting ? 300 : 0),
              transitionTimingFunction: LUCIAN_EASE,
            },
          ]}
        >
          <Picture
            source={require("../../../../assets/images/dragon-paws.png")}
          />
        </Animated.View>
      </Animated.View>
    </View>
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
