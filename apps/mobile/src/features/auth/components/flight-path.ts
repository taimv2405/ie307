import { RIGHT, SCALE } from "./dragon-grid";

type Point = readonly [x: number, y: number];
/** Two control points and the point it goes to, like C in an SVG path. */
type Bend = readonly [Point, Point, Point];

/** From the neck to the end of the tail, in pixels. */
export const BODY = 380;

/** How far behind the card the tail goes in the end, along the path. */
const INSIDE = 76;

/** How far it turns to either side while it slithers, in radians. */
const SWAY = 0.42;

export type FlightPath = {
  /** From the perch to where none of the dragon can be seen any more. */
  length: number;
  /** From one end of the points below to the other. */
  whole: number;
  /** How much of the way comes before the perch, for the body to hang on. */
  before: number;
  /** Evenly spaced along the way. */
  x: number[];
  y: number[];
  /** Where it is going, in radians. Never jumps from one turn to the next. */
  heading: number[];
  /** Between these it is in front of the card, otherwise behind it. */
  front: readonly [from: number, to: number];
  /** Up to here it goes to the right, and then to the left. */
  corner: number;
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
  const chest: Point = [width - 84, 20];
  // Behind the card, further back than the tail is at first.
  const lair: Point = [60, height * 0.4];

  const top: Point = [width - 28, -60];
  const corner: Point = [width - 2, -32];
  const from: Point = [width - 14, 52];
  const to: Point = [58, height * 0.89];
  const middle: Point = [width - 74, height * 0.45];
  const hidden: Point = [width * 0.25, height * 0.3];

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
  // Half of what is left to turn until it is level.
  const level = (Math.PI - down - SWAY) / 2;
  const low = add(to, -44, 44 * Math.tan(level));
  const left = add(low, -34, -32);
  const inside = add(left, 42, -56);

  const bends: Bend[] = [
    [add(lair, 0, height * 0.6), add(chest, 0, height * 0.85), chest],
    [add(chest, 0, -20), add(perch, -10, 16), perch],
    [add(perch, 10, -16), add(top, -16, 0), top],
    [add(top, 15, 0), add(corner, 0, -16), corner],
    [add(corner, 0, 30), add(from, ...along(-1, -30)), from],
    [add(from, ...along(-1)), add(one, ...along(1, -swing)), one],
    [add(one, ...along(1)), add(two, ...along(-1, -swing)), two],
    [add(two, ...along(-1)), add(to, ...along(1, -swing)), to],
    [add(to, ...along(1, 15)), add(low, 15, 0), low],
    [add(low, -19, 0), add(left, 0, 18), left],
    [add(left, 0, -30), add(inside, -22, 12), inside],
    [add(inside, 90, -49), add(middle, 0, 90), middle],
    [add(middle, 0, -60), add(hidden, 90, 0), hidden],
  ];

  const fine: Point[] = [lair];
  const reached: number[] = [];
  const run = [0];
  let start = lair;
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

  const before = reached[1];
  const behind = reached[9] - before;
  return {
    length: behind + BODY + INSIDE,
    whole: all,
    before,
    x,
    y,
    heading,
    // Both are clear of the card, so nobody sees it change sides.
    front: [reached[2] - before, behind],
    corner: reached[3] - before,
    dive: reached[4] - before,
  };
}

/** Where something is this far from the perch, or before it if negative. */
export function placeOn(path: FlightPath, distance: number) {
  "worklet";
  const { whole, before, x, y, heading, front } = path;
  const at = Math.min(Math.max(distance, -before), whole - before);
  const exact = ((at + before) / whole) * (x.length - 1);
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

/** How far ahead of the neck the head looks, in pixels. */
const AHEAD = 40;
/** How long the head takes to turn over, and where it does that first. */
const TURNING = 56;
const TAKE_OFF = 30;

/**
 * The head when the neck is this far from the perch. It never rolls onto its
 * back: to go the other way it turns over like a sheet of paper.
 */
export function headOn(path: FlightPath, distance: number) {
  "worklet";
  const { corner, dive, front } = path;
  const left = (front[1] - distance) / (front[1] - dive);
  const lead = Math.min(distance, AHEAD * Math.min(Math.max(left, 0), 1));
  const at = distance + lead;
  let side = 1;
  for (const flip of [TAKE_OFF, corner, front[1]]) {
    const part = Math.min(Math.max((at - flip) / TURNING + 0.5, 0), 1);
    side *= Math.cos(Math.PI * part);
  }
  const { heading } = placeOn(path, at);
  const settled = Math.min(1, distance / 60);
  return {
    /** From 1, looking to the left, to -1, looking to the right. */
    side,
    /** How far the nose points down, in radians. */
    down: Math.asin(Math.sin(heading)) * 0.85 * settled,
    // Goes behind the card while only its edge can be seen.
    inFront: at < front[1],
  };
}
