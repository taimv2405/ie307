import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { U062_SHAKE_EASE } from "./lucian-tokens";

/** Card shake for a refused sign-in (#062 u062-no keyframes). */
export function useCardShake() {
  const reducedMotion = useReducedMotion();
  const shakeX = useSharedValue(0);
  const shakeRot = useSharedValue(0);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: shakeX.value },
      { rotate: `${shakeRot.value}deg` },
    ],
  }));

  function shake() {
    if (reducedMotion) return;
    shakeX.set(
      withSequence(
        withTiming(-9, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(8, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(-6, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(4, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(-2, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(0, { duration: 125, easing: U062_SHAKE_EASE }),
      ),
    );
    shakeRot.set(
      withSequence(
        withTiming(-0.6, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(0.5, { duration: 75, easing: U062_SHAKE_EASE }),
        withTiming(0, { duration: 150, easing: U062_SHAKE_EASE }),
      ),
    );
  }

  return { style, shake };
}
