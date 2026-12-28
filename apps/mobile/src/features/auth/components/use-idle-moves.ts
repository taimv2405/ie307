import { useEffect } from "react";
import {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { SCALE } from "./dragon-grid";
import { ACT_MS, ACTS, AT_REST, follow, type IdleAct } from "./idle-acts";

/** How long it takes to be back where it was when it is interrupted. */
const LET_GO_MS = 200;

export type IdleMoves = {
  /** The latest act, even after it is over. */
  act: SharedValue<IdleAct>;
  /** How long it has been going on. */
  ms: SharedValue<number>;
  /** How much there is to see of it, from 0 to 1. */
  amount: SharedValue<number>;
};

export function useIdleMoves(current: IdleAct | null): IdleMoves {
  const act = useSharedValue<IdleAct>("grooming");
  const ms = useSharedValue(0);
  const amount = useSharedValue(0);

  useEffect(() => {
    if (!current) return;
    const duration = ACT_MS[current];
    act.set(current);
    amount.set(1);
    ms.set(0);
    ms.set(withTiming(duration, { duration, easing: Easing.linear }));
    return () => amount.set(withTiming(0, { duration: LET_GO_MS }));
  }, [current, act, ms, amount]);

  return { act, ms, amount };
}

/** Moves something away from where it is at rest. */
export function useMovesOf(
  part: keyof typeof AT_REST,
  { act, ms, amount }: IdleMoves,
) {
  const rest = AT_REST[part];
  return useAnimatedStyle(() => {
    const { x, y, turn } = ACTS[act.value][part];
    return {
      transform: [
        { translateX: (follow(x, ms.value) - rest.x) * amount.value * SCALE },
        { translateY: (follow(y, ms.value) - rest.y) * amount.value * SCALE },
        { rotate: `${follow(turn, ms.value) * amount.value}deg` },
      ],
    };
  });
}
