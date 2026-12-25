import { useState } from "react";

/**
 * Whether a Pressable is held down, for its pressed look.
 *
 * Use it instead of `style={({ pressed }) => ...}`: on Android a style
 * function on Pressable loses all its styles in this app, so the button
 * shrinks to its content and loses its background.
 */
export function usePressed() {
  const [pressed, setPressed] = useState(false);
  return {
    pressed,
    pressHandlers: {
      onPressIn: () => setPressed(true),
      onPressOut: () => setPressed(false),
    },
  };
}
