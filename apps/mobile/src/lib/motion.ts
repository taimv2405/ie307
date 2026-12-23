import { cubicBezier, useReducedMotion } from "react-native-reanimated";

/** Easing curves shared by the Lucian UX/UI elements on this screen. */
export const LUCIAN_EASE = cubicBezier(0.2, 0.8, 0.2, 1);
export const LUCIAN_SPRING = cubicBezier(0.34, 1.45, 0.64, 1);

/** Returns durations as given, or 0 when the device asks for less motion. */
export function useMotionMs() {
  const reducedMotion = useReducedMotion();
  return (ms: number) => (reducedMotion ? 0 : ms);
}
