import type { TextLayoutEvent } from "react-native";

export type TextLine = Pick<
  TextLayoutEvent["nativeEvent"]["lines"][number],
  "text" | "x" | "y" | "width" | "height"
>;

/** Fingers are not that exact. */
const SLACK = 8;
const WIDE =
  /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]|\p{Extended_Pictographic}/u;

/** Kana and kanji take about twice the room of other characters. */
const getWidth = (character: string) => (WIDE.test(character) ? 1 : 0.55);

/** The place of the character that is drawn at a point of a text. */
export function getCharacterAt(
  lines: readonly TextLine[],
  x: number,
  y: number,
): number | null {
  let start = 0;
  for (const line of lines) {
    if (y < line.y || y >= line.y + line.height) {
      start += line.text.length;
      continue;
    }
    const along = x - line.x;
    if (along < -SLACK || along > line.width + SLACK) return null;

    const characters = [...line.text.trimEnd()];
    const total = characters.reduce((sum, one) => sum + getWidth(one), 0);
    let left = (along / line.width) * total;
    let at = start;
    for (const character of characters.slice(0, -1)) {
      left -= getWidth(character);
      if (left < 0) return at;
      at += character.length;
    }
    return characters.length > 0 ? at : null;
  }
  return null;
}
