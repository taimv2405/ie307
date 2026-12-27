/** The avatar is 100 wide in these units, so its edge is at 50. */
export const EDGE = 50;
/** Half of the drawn area; leaves room for ears and petals. */
export const FRAME_REACH = 76;

export type Point = { x: number; y: number };

/** Angles are those of a clock: 0 at the top, 90 at the right. */
export function at(angle: number, reach: number): Point {
  const radians = ((angle - 90) * Math.PI) / 180;
  return { x: Math.cos(radians) * reach, y: Math.sin(radians) * reach };
}

export const xy = ({ x, y }: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;

export function every(count: number) {
  return Array.from({ length: count }, (_, i) => (i * 360) / count);
}

/** For what is drawn upright around 0 0; `turn` counts on from the ring. */
export function placeOnRing(
  angle: number,
  reach: number,
  { scale = 1, turn = 0 } = {},
) {
  return `translate(${xy(at(angle, reach))}) rotate(${angle + turn}) scale(${scale})`;
}

type Edges = readonly [inner: number, outer: number];

/** A shape that follows the ring, as wide as it likes on the way. */
export function makeArc(
  from: number,
  to: number,
  getEdges: (part: number) => Edges,
  step = 3,
): string {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) / step));
  const outer: string[] = [];
  const inner: string[] = [];
  for (let index = 0; index <= count; index++) {
    const part = index / count;
    const angle = from + (to - from) * part;
    const [near, far] = getEdges(part);
    outer.push(xy(at(angle, far)));
    inner.push(xy(at(angle, near)));
  }
  return `M${[...outer, ...inner.reverse()].join("L")}Z`;
}

/** A line that follows the ring and may wander from it. */
export function makeRingLine(
  from: number,
  to: number,
  getReach: (angle: number) => number,
  step = 3,
): string {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) / step));
  const points = Array.from({ length: count + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / count;
    return xy(at(angle, getReach(angle)));
  });
  return `M${points.join("L")}`;
}
