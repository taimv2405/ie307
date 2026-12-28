import type { ViewStyle } from "react-native";

// The drawings are in assets/icon-source. All of them share one grid, with the
// top edge of the card at y = 0.
export const SCALE = 0.238;
export const LEFT = -300;
export const TOP = -330;
/** From the right edge of the card to that of the drawings, in pixels. */
export const RIGHT = 4;

/** Where a drawing sits: left, top, width and height on that grid. */
export function place(
  x: number,
  y: number,
  width: number,
  height: number,
): ViewStyle {
  return {
    position: "absolute",
    left: (x - LEFT) * SCALE,
    top: (y - TOP) * SCALE,
    width: width * SCALE,
    height: height * SCALE,
  };
}

export const move = (x: number, y: number) => ({
  transform: [{ translateX: x * SCALE }, { translateY: y * SCALE }],
});
