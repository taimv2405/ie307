/**
 * Watching the form, covering its eyes, looking out between its hands, or
 * flying a lap around the card once someone is let in.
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
export const FLIGHT_MS = 1700;
/** How long the form stays for the dragon to fly around it and sit down. */
export const LEAVE_MS = TAKE_OFF_MS + FLIGHT_MS + 180;
