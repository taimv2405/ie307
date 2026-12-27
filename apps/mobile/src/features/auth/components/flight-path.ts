import { RIGHT, SCALE } from "./dragon-grid";

type Point = readonly [x: number, y: number];
/** Two control points and the point it goes to, like C in an SVG path. */
type Bend = readonly [Point, Point, Point];

export type FlightPath = {
  length: number;
  /** Evenly spaced along the way. The last ones are the first ones again. */
  x: number[];
  y: number[];
  /** Where it is going, in radians. Never jumps from one turn to the next. */
  heading: number[];
  /** Between these it is in front of the card, otherwise behind it. */
  front: readonly [from: number, to: number];
};

const add = ([x, y]: Point, dx: number, dy: number): Point => [x + dx, y + dy];

/**
 * Once around the card: from where the head looks over it, around the top right
 * corner, across the front to the bottom left one, and back behind the card.
 * In pixels from the top left corner of the card.
 */
export function flightPath(width: number, height: number): FlightPath {
  // The neck, on the grid of the drawings.
  const neck = (x: number, y: number): Point => [
    width - RIGHT + (x - 280) * SCALE,
    y * SCALE,
  ];
  const perch = neck(40, -110);
  const nape = neck(104, -50);
  const chest = neck(120, 40);

  const back: Point = [width - 92, -80];
  const top: Point = [width - 54, -114];
  const corner: Point = [width - 8, -66];
  const from: Point = [width - 58, 74];
  const to: Point = [40, height - 38];
  const left: Point = [0, height + 14];
  const below: Point = [38, height + 52];
  const under: Point = [82, height + 10];

  const across = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const dive = (angle: number, by: number) =>
    [Math.cos(across + angle) * by, Math.sin(across + angle) * by] as const;
  const third = Math.hypot(to[0] - from[0], to[1] - from[1]) / 3;

  const bends: Bend[] = [
    [add(perch, -20, -18), add(back, 0, 14), back],
    [add(back, 0, -21), add(top, -22, 0), top],
    [add(top, 25, 0), add(corner, 0, -25), corner],
    [add(corner, 0, 42), add(from, ...dive(0.2, -38)), from],
    [add(from, ...dive(0.2, third)), add(to, ...dive(0.2, -third)), to],
    [add(to, ...dive(0.2, 30)), add(left, 0, -22), left],
    [add(left, 0, 21), add(below, -21, 0), below],
    [add(below, 24, 0), add(under, 0, 23), under],
    [add(under, 0, -height * 0.4), add(chest, 0, height * 0.4), chest],
    [add(chest, -0.2, -8), add(nape, 3.2, 6), nape],
    [add(nape, -3.2, -6), add(perch, 6, 5.4), perch],
  ];

  const fine: Point[] = [perch];
  const reached: number[] = [];
  const run = [0];
  let start = perch;
  for (const [out, into, end] of bends) {
    for (let step = 1; step <= 40; step++) {
      const t = step / 40;
      const u = 1 - t;
      const at = (k: 0 | 1) =>
        u ** 3 * start[k] +
        3 * u * u * t * out[k] +
        3 * u * t * t * into[k] +
        t ** 3 * end[k];
      const last = fine[fine.length - 1];
      const next: Point = [at(0), at(1)];
      run.push(
        run[run.length - 1] + Math.hypot(next[0] - last[0], next[1] - last[1]),
      );
      fine.push(next);
    }
    reached.push(run[run.length - 1]);
    start = end;
  }

  const length = run[run.length - 1];
  const count = Math.round(length / 4);
  const x: number[] = [];
  const y: number[] = [];
  const heading: number[] = [];
  for (let i = 0, k = 1; i <= count; i++) {
    const at = (length * i) / count;
    while (k < run.length - 1 && run[k] < at) k++;
    const [a, b] = [fine[k - 1], fine[k]];
    const part = (at - run[k - 1]) / (run[k] - run[k - 1]);
    x.push(a[0] + (b[0] - a[0]) * part);
    y.push(a[1] + (b[1] - a[1]) * part);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const before = i ? heading[i - 1] : angle;
    const turns = Math.round((before - angle) / (2 * Math.PI));
    heading.push(angle + turns * 2 * Math.PI);
  }

  // Both are clear of the card, so nobody sees it change sides.
  return { length, x, y, heading, front: [reached[1], reached[6]] };
}

/** Where something is after going this far, from any lap before or after. */
export function placeOn(path: FlightPath, distance: number) {
  "worklet";
  const { length, x, y, heading, front } = path;
  const at = ((distance % length) + length) % length;
  const exact = (at / length) * (x.length - 1);
  const i = Math.min(Math.floor(exact), x.length - 2);
  const part = exact - i;
  const between = (list: number[]) => list[i] + (list[i + 1] - list[i]) * part;
  return {
    x: between(x),
    y: between(y),
    heading: between(heading),
    inFront: at >= front[0] && at < front[1],
  };
}
