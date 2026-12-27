import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { ClipPath, Defs, G, Path } from "react-native-svg";

import { dragonBody } from "./dragon-body";
import { RIGHT, SCALE } from "./dragon-grid";

const COIL_MS = 560;

type DragonCoilProps = {
  /** Size of the card. */
  width: number;
  height: number;
  /** How far the card ends above the bottom of the box this is in. */
  cardBottom: number;
};

/**
 * The body in front of the card, from the tail across to the far corner and
 * back into the neck.
 */
export function DragonCoil({ width, height, cardBottom }: DragonCoilProps) {
  const grown = useSharedValue(0);
  useEffect(() => {
    grown.set(
      withTiming(1, { duration: COIL_MS, easing: Easing.inOut(Easing.quad) }),
    );
  }, [grown]);

  // On the grid of the drawings, from the bottom left corner of the card. Both
  // ends follow the curves that the tail and the neck are drawn along.
  const neck = (x: number, y: number) =>
    [(width - RIGHT) / SCALE - 280 + x, y - height / SCALE] as const;
  const start = [130, 24] as const;
  const end = neck(115.5, -14);
  const { edges, skin, fins, scales } = dragonBody(
    start,
    [
      [
        [146, 36],
        [169, 42],
        [186, 36],
      ],
      [
        [203, 30],
        [222, 12],
        [234, -14],
      ],
      [[463, -525], neck(220, 810), neck(220, 250)],
      [neck(220, 130), neck(122, 140), neck(120, 40)],
      [neck(119.5, 20), neck(118, 2), end],
    ],
    [16, 50],
  );

  // A window that slides along the body uncovers it from the tail to the head.
  // The drawing slides the other way inside of it, so it stays where it is.
  const angle = Math.atan2(end[1] - start[1], end[0] - start[0]);
  const side = Math.hypot(end[0] - start[0], end[1] - start[1]) + 320;
  const middle = {
    x: (start[0] + end[0]) / 2,
    y: (start[1] + end[1]) / 2,
  };
  const size = side * SCALE;
  const windowStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${angle}rad` },
      { translateX: (grown.value - 1) * size },
    ],
  }));
  const drawingStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: (1 - grown.value) * size },
      { rotate: `${-angle}rad` },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.window,
        {
          left: middle.x * SCALE - size / 2,
          bottom: cardBottom - middle.y * SCALE - size / 2,
          width: size,
          height: size,
        },
        windowStyle,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, drawingStyle]}>
        <Svg
          width="100%"
          height="100%"
          viewBox={`${middle.x - side / 2} ${middle.y - side / 2} ${side} ${side}`}
        >
          <Defs>
            <ClipPath id="dragonCoilSkin">
              <Path d={skin} />
            </ClipPath>
          </Defs>
          <G stroke="#0B4C96" strokeLinejoin="round">
            <Path d={fins} strokeWidth={25} />
            <Path d={edges} fill="none" strokeWidth={16} />
          </G>
          <Path
            d={fins}
            fill="#6AC7FB"
            stroke="#6AC7FB"
            strokeWidth={9}
            strokeLinejoin="round"
          />
          <Path d={skin} fill="#fff" />
          <G clipPath="url(#dragonCoilSkin)">
            <Path
              d={scales}
              fill="none"
              stroke="#CBE6FF"
              strokeWidth={6}
              strokeLinecap="round"
            />
          </G>
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Android stacks by elevation, and the card has 8.
  window: { position: "absolute", overflow: "hidden", elevation: 9 },
});
