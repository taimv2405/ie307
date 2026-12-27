import type { Point } from "../trails";

/** A place beside a line: so far to its side, and a bit ahead. */
export function getBeside(
  points: readonly Point[],
  index: number,
  side: number,
  ahead = 0,
): Point {
  const from = points[Math.max(0, index - 1)];
  const to = points[Math.min(points.length - 1, index + 1)];
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const along = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  return {
    x: points[index].x - along.y * side + along.x * ahead,
    y: points[index].y + along.x * side + along.y * ahead,
  };
}

export const toText = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** A line whose width changes on the way, such as a root. */
export function makeRibbon(
  points: readonly Point[],
  getHalfWidth: (part: number) => number,
): string {
  const getSide = (side: 1 | -1) =>
    points.map((_, index) => {
      const half = getHalfWidth(index / (points.length - 1));
      return toText(getBeside(points, index, side * half));
    });
  return `M${getSide(1).join("L")}L${getSide(-1).reverse().join("L")}Z`;
}
