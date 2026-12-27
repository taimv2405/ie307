import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { SCALE } from "./dragon-grid";

const grow = {
  from: { transform: [{ scale: 0 }] },
  to: { transform: [{ scale: 1 }] },
};
/** Two flicks, then a long rest. */
const wag = {
  "0%": { transform: [{ rotate: "0deg" }] },
  "6%": { transform: [{ rotate: "-3deg" }] },
  "13%": { transform: [{ rotate: "5deg" }] },
  "20%": { transform: [{ rotate: "-2deg" }] },
  "27%": { transform: [{ rotate: "4deg" }] },
  "36%": { transform: [{ rotate: "0deg" }] },
  "100%": { transform: [{ rotate: "0deg" }] },
};

/**
 * Comes out from under the card and goes up over its corner. That takes two
 * of them moving as one: this one behind the card, and one in front that only
 * shows the end.
 */
export function DragonTail({
  cardBottom,
  flight,
  inFront = false,
}: {
  /** How far the card ends above the bottom of the box they are in. */
  cardBottom: number;
  /** From 0 to 1 while the dragon is away. It takes its tail along. */
  flight: SharedValue<number>;
  inFront?: boolean;
}) {
  const ms = useMotionMs();
  const awayStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(flight.value, [0, 0.05, 0.95, 1], [1, 0, 0, 1]) },
    ],
  }));
  return (
    <View
      pointerEvents="none"
      style={[
        styles.room,
        { bottom: cardBottom - (ROOM.top + ROOM.height) * SCALE },
        inFront && styles.inFront,
      ]}
    >
      <Animated.View style={[styles.tail, awayStyle]}>
        <Animated.View
          style={[
            styles.around,
            {
              animationName: grow,
              animationDuration: ms(520),
              animationDelay: ms(820),
              animationTimingFunction: LUCIAN_SPRING,
              animationFillMode: "backwards",
            },
          ]}
        >
          <Animated.View
            style={[
              styles.around,
              {
                animationName: wag,
                animationDuration: ms(4600),
                animationDelay: ms(1500),
                animationIterationCount: "infinite",
                animationTimingFunction: "ease-in-out",
              },
            ]}
          >
            <Image
              source={require("../../../../assets/images/dragon-tail.png")}
              style={styles.picture}
              accessible={false}
              aria-hidden
            />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

// Same scale as the rest of the dragon, from the bottom left corner of the card.
const ROOM = { left: -130, top: -240, width: 306, height: 360 };
const TAIL = { left: -80, top: -180, width: 380, height: 270 };
// Where the tail goes under the card.
const ROOT = "80% 67%";

const styles = StyleSheet.create({
  room: {
    position: "absolute",
    left: ROOM.left * SCALE,
    width: ROOM.width * SCALE,
    height: ROOM.height * SCALE,
  },
  // Android stacks by elevation, and the card has 8.
  inFront: { overflow: "hidden", elevation: 9 },
  tail: {
    position: "absolute",
    left: (TAIL.left - ROOM.left) * SCALE,
    top: (TAIL.top - ROOM.top) * SCALE,
    width: TAIL.width * SCALE,
    height: TAIL.height * SCALE,
    transformOrigin: ROOT,
  },
  around: { width: "100%", height: "100%", transformOrigin: ROOT },
  picture: { width: "100%", height: "100%" },
});
