import { useIsFocused } from "expo-router/react-navigation";
import { useState } from "react";

/**
 * Holds back a change until the screen is in front again, so its animation
 * plays where the user can see it and not behind another screen.
 */
export function useWhileFocused<T>(value: T) {
  const focused = useIsFocused();
  const [shown, setShown] = useState(value);

  if (focused && shown !== value) {
    setShown(value);
  }

  return shown;
}
