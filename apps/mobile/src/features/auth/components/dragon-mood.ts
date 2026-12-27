/**
 * Watching the form, covering its eyes, looking out between its hands, or
 * coiled around the card once someone is let in.
 */
export type DragonMood = "watching" | "hiding" | "peeking" | "coiled";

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
  if (done) return "coiled";
  if (!active) return "watching";
  return visible ? "peeking" : "hiding";
}

/** How long the form stays for the dragon to coil around it. */
export const COILED_MS = 1150;
