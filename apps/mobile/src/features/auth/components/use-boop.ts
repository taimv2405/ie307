import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { UX_EASE } from "../lucian-tokens";

/** A pat on the head: the dragon nods with its eye shut, and stars fly up. */
export function useBoop() {
  const nod = useSharedValue(0);
  const shut = useSharedValue(0);
  const burst = useSharedValue(0);

  const nodStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${nod.value}deg` }],
  }));
  const shutEyeStyle = useAnimatedStyle(() => ({ opacity: shut.value }));

  function boop() {
    nod.set(
      withSequence(
        withTiming(-5, { duration: 90, easing: UX_EASE }),
        withTiming(0, { duration: 160, easing: UX_EASE }),
      ),
    );
    shut.set(
      withSequence(
        withTiming(1, { duration: 60 }),
        withDelay(320, withTiming(0, { duration: 120 })),
      ),
    );
    burst.set(0);
    burst.set(withTiming(1, { duration: 620, easing: Easing.linear }));
  }

  return { nodStyle, shutEyeStyle, burst, boop };
}
