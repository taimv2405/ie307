/** Watching the form, covering its eyes, or looking out between its hands. */
export type DragonMood = "watching" | "hiding" | "peeking";

export function dragonMood(password: {
  focused: boolean;
  visible: boolean;
  typed: boolean;
}): DragonMood {
  if (password.visible) {
    // On the web the field loses focus when the eye button is clicked.
    return password.focused || password.typed ? "peeking" : "watching";
  }
  return password.focused ? "hiding" : "watching";
}
