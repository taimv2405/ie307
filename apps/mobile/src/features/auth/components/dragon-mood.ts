/** Watching the form, covering its eyes, or looking out between its hands. */
export type DragonMood = "watching" | "hiding" | "peeking";

export function dragonMood(password: {
  /** In the password field, or on its eye button. */
  active: boolean;
  visible: boolean;
}): DragonMood {
  if (!password.active) return "watching";
  return password.visible ? "peeking" : "hiding";
}
