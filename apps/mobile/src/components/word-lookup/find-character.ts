import type { ViewInstance } from "react-native";

import { getCharacterAt, type TextLine } from "./character-at";

export type DrawnText = {
  /** Has the size of the text. */
  element: ViewInstance | null;
  /** Stays empty on the web, which can tell without them. */
  lines: readonly TextLine[];
};

export type TapPoint = { pageX: number; pageY: number };

/** Which character of a text was tapped, or null when none was. */
export function findCharacter(
  { element, lines }: DrawnText,
  { pageX, pageY }: TapPoint,
): Promise<number | null> {
  return new Promise((resolve) => {
    if (!element) {
      resolve(null);
      return;
    }
    element.measure((_x, _y, _width, _height, left, top) =>
      resolve(getCharacterAt(lines, pageX - left, pageY - top)),
    );
  });
}
