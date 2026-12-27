import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

import { place, SCALE } from "./dragon-grid";
import { StarShape } from "./star-shape";

// How far each star ends up to the side, and how high it goes on the way.
const JETS = [
  { side: -135, height: 62 },
  { side: -48, height: 100 },
  { side: 48, height: 100 },
  { side: 135, height: 62 },
];

type JetProps = {
  /** How much of the burst is over, from 0 to 1. */
  burst: SharedValue<number>;
};

/** Four small stars that shoot up from the top of the head and fall apart. */
export function StarFountain({ burst }: JetProps) {
  return JETS.map((jet) => <Jet key={jet.side} burst={burst} {...jet} />);
}

function Jet({ burst, side, height }: JetProps & (typeof JETS)[number]) {
  const style = useAnimatedStyle(() => {
    const t = burst.value;
    return {
      opacity: interpolate(t, [0, 0.08, 0.65, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: side * SCALE * t },
        { translateY: (36 * t - 4 * height * t * (1 - t)) * SCALE },
        { rotate: `${side * t}deg` },
        { scale: interpolate(t, [0, 0.3, 1], [0.4, 1, 0.8]) },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[place(-97, -247, 48, 48), style]}
    >
      <StarShape />
    </Animated.View>
  );
}
