import { castRally, getRallySteps, type RallySentence } from "@ie307/contracts";

import type { PlayStep } from "./stage-plan";

export function toPlaySteps(sentence: RallySentence): PlayStep[] {
  return getRallySteps(sentence).map(({ from, to, action, stamp, phase }) => ({
    from: castRally(sentence, from),
    to: castRally(sentence, to),
    action,
    stamp,
    group: phase * 2 + (action === "order" ? -1 : 0),
  }));
}
