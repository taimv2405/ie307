import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import Svg, { Circle, G, Path } from "react-native-svg";

import { place, SCALE } from "./dragon-grid";
import { ACTS, follow } from "./idle-acts";
import { type IdleMoves, useMovesOf } from "./use-idle-moves";

const COVER = "#EE5A3C";
const SPINE = "#C6432A";

// The strokes of あ, in the order they are written.
const LETTER = [
  "M21 29C40 31 60 29 77 24",
  "M45 10C41 34 42 62 51 86",
  "M66 42C60 62 44 82 29 82C17 82 17 64 32 54C48 43 82 42 82 64C82 78 70 86 58 88",
];

type PropProps = { moves: IdleMoves };

/** It is open towards the dragon, so what we see is the cover. */
export function Book({ moves }: PropProps) {
  const { act, ms, amount } = moves;
  const bookStyle = useMovesOf("book", moves);
  const shownStyle = useShown(moves);
  const pageStyle = useAnimatedStyle(() => {
    const turned = follow(ACTS[act.value].page, ms.value) * amount.value;
    return { transform: [{ scaleX: 0.8 + 0.3 * turned }] };
  });
  return (
    <Animated.View style={[place(-454, 25, 216, 230), bookStyle, shownStyle]}>
      <BookLayer>
        <Path d="M-52 -58L74 -86V50L-52 62Z" fill={SPINE} />
        <Path d="M-52 -58L70 -76V56L-52 62Z" fill="#fff" />
      </BookLayer>
      <Animated.View style={[styles.page, pageStyle]}>
        <BookLayer>
          <Path d="M-52 -58L70 -80V62L-52 62Z" fill="#fff" />
        </BookLayer>
      </Animated.View>
      <BookLayer>
        <Path d="M-60 -60L52 -74V74L-60 64Z" fill={COVER} />
        <Path d="M-42 -55V58" stroke={SPINE} />
        <G transform="translate(-38 -46) scale(0.9)">
          {LETTER.map((stroke) => (
            <Path
              key={stroke}
              d={stroke}
              fill="none"
              stroke="#fff"
              strokeWidth={9.5}
            />
          ))}
        </G>
      </BookLayer>
    </Animated.View>
  );
}

function BookLayer({ children }: { children: ReactNode }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="-90 -96 180 192">
      <G
        stroke="#0B4C96"
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </G>
    </Svg>
  );
}

/** Once they are on its nose, that hides the lens on the other side. */
export function Glasses({ moves }: PropProps) {
  const { act, ms, amount } = moves;
  const glassesStyle = useMovesOf("glasses", moves);
  const shownStyle = useShown(moves);
  const otherLensStyle = useAnimatedStyle(() => {
    const hidden = 1 - follow(ACTS[act.value].otherLens, ms.value);
    return { transform: [{ scaleX: 1 - hidden * amount.value }] };
  });
  return (
    <Animated.View
      style={[place(-212, 44, 340, 112), glassesStyle, shownStyle]}
    >
      <Animated.View style={[styles.otherLens, otherLensStyle]}>
        <GlassesLayer>
          <Lens x={-114} />
        </GlassesLayer>
      </Animated.View>
      <GlassesLayer>
        <Path d="M45 -11Q79 -29 109 -31M-43 -10Q-57 -24 -71 -12" fill="none" />
        <Lens x={0} />
      </GlassesLayer>
    </Animated.View>
  );
}

function GlassesLayer({ children }: { children: ReactNode }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="-170 -56 340 112">
      <G stroke="#15181F" strokeWidth={11} strokeLinecap="round">
        {children}
      </G>
    </Svg>
  );
}

function Lens({ x }: { x: number }) {
  return (
    <>
      <Circle cx={x} r={45} fill="#6AC7FB" fillOpacity={0.14} />
      <Path
        d={`M${x - 26} -17Q${x - 20} -27 ${x - 10} -31`}
        fill="none"
        stroke="#fff"
        strokeWidth={6}
      />
    </>
  );
}

/** Takes the place of the eye in the picture, to follow the lines. */
export function ReadingEye({ moves: { act, ms, amount } }: PropProps) {
  const wornStyle = useAnimatedStyle(() => ({
    opacity:
      follow(ACTS[act.value].worn, ms.value) * amount.value > 0.9 ? 1 : 0,
  }));
  const lookStyle = useAnimatedStyle(() => {
    const { x, y } = ACTS[act.value].look;
    return {
      transform: [
        { translateX: follow(x, ms.value) * amount.value * SCALE },
        { translateY: follow(y, ms.value) * amount.value * SCALE },
      ],
    };
  });
  return (
    <Animated.View style={[place(-108.4, -154, 66, 66), styles.eye, wornStyle]}>
      <Animated.View style={[StyleSheet.absoluteFill, lookStyle]}>
        <Svg width="100%" height="100%" viewBox="-33 -33 66 66">
          <Circle r={29} fill="#172940" />
          <Circle cx={8.6} cy={-12.1} r={10} fill="#fff" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/** The card may not be there yet to hide them. */
function useShown({ amount }: IdleMoves) {
  return useAnimatedStyle(() => ({ opacity: amount.value > 0 ? 1 : 0 }));
}

const styles = StyleSheet.create({
  // Both turn around where they are joined to the rest.
  page: { ...StyleSheet.absoluteFill, transformOrigin: "21.1% 50%" },
  otherLens: { ...StyleSheet.absoluteFill, transformOrigin: "29.1% 50%" },
  eye: { borderRadius: 33 * SCALE, backgroundColor: "#fff" },
});
