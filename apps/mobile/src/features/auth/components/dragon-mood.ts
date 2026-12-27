/**
 * Watching the form, covering its eyes, looking out between its hands, or
 * flying around the card once someone is let in.
 */
export type DragonMood = "watching" | "hiding" | "peeking" | "flying";

export function dragonMood({
  done,
  active,
  visible,
}: {
  /** Signed in or signed up, and about to leave the form. */
  done: boolean;
  /** In the password field, or on its eye button. */
  active: boolean;
  visible: boolean;
}): DragonMood {
  if (done) return "flying";
  if (!active) return "watching";
  return visible ? "peeking" : "hiding";
}

/** For taking its hands down first. */
export const TAKE_OFF_MS = 120;
export const FLIGHT_MS = 2000;
/** How long the form stays: until all of the dragon has gone behind it. */
export const LEAVE_MS = TAKE_OFF_MS + FLIGHT_MS + 30;
