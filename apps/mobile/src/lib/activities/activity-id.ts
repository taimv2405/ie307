import { ACTIVITY_IDS, type ActivityId, type AnyActivityId } from "./types";

/** Everyone has these, the others were typed by the learner. */
export function isReadyMade(id: AnyActivityId): id is ActivityId {
  return ACTIVITY_IDS.some((activityId) => activityId === id);
}
