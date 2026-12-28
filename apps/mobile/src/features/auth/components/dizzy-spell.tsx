import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

import { place, SCALE } from "./dragon-grid";
import { StarShape } from "./star-shape";

// How often each of them happens during one spell.
const SWAYS = 3;
const EYE_TURNS = 4.7;
const STAR_LAPS = 2.8;

// Two turns outwards, made of half circles.
const SPIRAL =
  "M0 0A3.5 3.5 0 0 1 7 0A10.5 10.5 0 0 1 -14 0A17.5 17.5 0 0 1 21 0A24.5 24.5 0 0 1 -28 0";

type SpellProps = {
  /** How much of the spell is over, from 0 to 1. */
  spell: SharedValue<number>;
};

/** Rocks the head it is wrapped around, with a spiral for an eye and stars. */
export function DizzySpell({
  dizzy,
  spell,
  children,
}: SpellProps & { dizzy: boolean; children: ReactNode }) {
  const swayStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${-4.5 * Math.sin(2 * Math.PI * SWAYS * spell.value)}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.head, swayStyle]}>
      {children}
      {dizzy && <EyeAndStars spell={spell} />}
    </Animated.View>
  );
}

function EyeAndStars({ spell }: SpellProps) {
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(spell.value, [0, 0.03, 0.93, 1], [0, 1, 1, 0]),
  }));
  const eyeStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${360 * EYE_TURNS * spell.value}deg` }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, fadeStyle]}>
      <Animated.View style={[place(-112, -158, 74, 74), eyeStyle]}>
        <Svg width="100%" height="100%" viewBox="-32 -32 64 64">
          <Circle r={32} fill="#fff" />
          <Path
            d={SPIRAL}
            fill="none"
            stroke="#172940"
            strokeWidth={6.5}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
      <Star spell={spell} start={0} />
      <Star spell={spell} start={1 / 3} />
      <Star spell={spell} start={2 / 3} />
    </Animated.View>
  );
}

/**
 * Circles between the whisker and the horns, which are as yellow as it is.
 * `start` is how far around it begins.
 */
function Star({ spell, start }: SpellProps & { start: number }) {
  const orbitStyle = useAnimatedStyle(() => {
    const angle = 2 * Math.PI * (start + STAR_LAPS * spell.value);
    return {
      transform: [
        { translateX: 78 * SCALE * Math.cos(angle) },
        { translateY: 24 * SCALE * Math.sin(angle) },
        { scale: 0.88 + 0.12 * Math.sin(angle) },
      ],
    };
  });
  return (
    <Animated.View style={[place(-130, -292, 84, 84), orbitStyle]}>
      <StarShape />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Rocks around the point where the neck goes behind the card.
  head: { width: "100%", height: "100%", transformOrigin: "71% 79%" },
});
