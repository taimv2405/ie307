import { RIGHT, SCALE } from "./dragon-grid";

type Point = readonly [x: number, y: number];
/** Two control points and the point it goes to, like C in an SVG path. */
type Bend = readonly [Point, Point, Point];

/** From the neck to the end of the tail, in pixels. */
export const BODY = 310;

/** How far it turns to either side while it slithers, in radians. */
const SWAY = 0.42;

export type FlightPath = {
  /** From the perch to the end. */
  length: number;
  /** How much of the way comes before the perch, for the body to hang on. */
  before: number;
  /** Evenly spaced along the way. */
  x: number[];
  y: number[];
  /** Where it is going, in radians. Never jumps from one turn to the next. */
  heading: number[];
  /** Between these it is in front of the card, otherwise behind it. */
  front: readonly [from: number, to: number];
  /** From here on it goes down across the card. */
  dive: number;
};

const add = ([x, y]: Point, dx: number, dy: number): Point => [x + dx, y + dy];

/**
 * From where the head looks over the card, around the top right corner, down
 * across the front to the bottom left one, and around the left edge until all
 * of the dragon is behind the card. In pixels from its top left corner.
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
  const tail: Point = [chest[0], chest[1] + BODY];

  const top: Point = [width - 40, -72];
  const corner: Point = [width - 8, -36];
  const from: Point = [width - 50, 56];
  const to: Point = [58, height * 0.85];
  const low: Point = [14, height * 0.92];
  const left: Point = [-20, height * 0.92 - 32];
  const middle: Point = [width * 0.36, height * 0.68];
  const hidden: Point = [width - 88, height * 0.29];

  // Slithers down across the card: out to one side of the straight line, to
  // the other, and back.
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const down = Math.atan2(dy, dx);
  const swing = Math.hypot(dx, dy) / 9;
  const along = (side: number, by = swing) =>
    [
      Math.cos(down + side * SWAY) * by,
      Math.sin(down + side * SWAY) * by,
    ] as const;
  const one = add(from, dx / 3, dy / 3);
  const two = add(from, (dx * 2) / 3, (dy * 2) / 3);

  const bends: Bend[] = [
    [add(tail, 0, -100), add(chest, 0, 100), chest],
    [add(chest, -0.2, -8), add(nape, 3.2, 6), nape],
    [add(nape, -3.2, -6), add(perch, 6, 5.4), perch],
    [add(perch, -18, -16.2), add(top, -21, 0), top],
    [add(top, 17, 0), add(corner, 0, -18), corner],
    [add(corner, 0, 30), add(from, ...along(-1, -30)), from],
    [add(from, ...along(-1)), add(one, ...along(1, -swing)), one],
    [add(one, ...along(1)), add(two, ...along(-1, -swing)), two],
    [add(two, ...along(-1)), add(to, ...along(1, -swing)), to],
    [add(to, ...along(1, 24)), add(low, 22, 0), low],
    [add(low, -19, 0), add(left, 0, 18), left],
    [add(left, 0, -50), add(middle, -60, 20), middle],
    [add(middle, 70, -23), add(hidden, 0, 100), hidden],
  ];

  const fine: Point[] = [tail];
  const reached: number[] = [];
  const run = [0];
  let start = tail;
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

  const all = run[run.length - 1];
  const count = Math.round(all / 4);
  const x: number[] = [];
  const y: number[] = [];
  const heading: number[] = [];
  for (let i = 0, k = 1; i <= count; i++) {
    const at = (all * i) / count;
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

  const before = reached[2];
  return {
    length: all - before,
    before,
    x,
    y,
    heading,
    // Both are clear of the card, so nobody sees it change sides.
    front: [reached[3] - before, reached[10] - before],
    dive: reached[5] - before,
  };
}

/** Where something is this far from the perch, or before it if negative. */
export function placeOn(path: FlightPath, distance: number) {
  "worklet";
  const { length, before, x, y, heading, front } = path;
  const at = Math.min(Math.max(distance, -before), length);
  const exact = ((at + before) / (length + before)) * (x.length - 1);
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
