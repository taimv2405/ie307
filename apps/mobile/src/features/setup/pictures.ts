import type { Drawing, DrawingStyle } from "@ie307/contracts";

import { makeDrawing } from "@/lib/look/style-parts";

/** The ones that make a good first picture without any changes. */
const STYLES: readonly DrawingStyle[] = [
  "jonna",
  "lorelei",
  "notionists",
  "open-peeps",
  "adventurer",
  "big-smile",
  "bears",
  "cats",
  "dogs",
  "critters",
  "bottts",
  "fun-emoji",
];
/** With the photo or the initials that is two rows of four. */
const PICTURE_COUNT = 7;

/** A handful of random pictures, each in another style. */
export function drawPictures(): Drawing[] {
  return STYLES.map((style) => ({ style, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, PICTURE_COUNT)
    .map(({ style }) => makeDrawing(style));
}
