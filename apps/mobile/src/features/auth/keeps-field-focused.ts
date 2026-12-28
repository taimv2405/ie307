import { Platform } from "react-native";

/**
 * On the web a click takes the focus out of the field someone is typing in, and
 * the dragon would stop covering its eyes. Phones leave the field alone.
 */
export const KEEPS_FIELD_FOCUSED = Platform.OS === "web" && {
  onMouseDown: (event: { preventDefault: () => void }) => {
    event.preventDefault();
  },
};
