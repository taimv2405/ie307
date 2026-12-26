import type { HiddenFloor } from "@ie307/contracts";

/** The map is drawn this wide and scaled to the screen. */
export const MAP_WIDTH = 390;
const CENTER = MAP_WIDTH / 2;

export type Point = { x: number; y: number };

/** The way through a floor below the palace, in points a few units apart. */
export type Trail = {
  /** From the upper edge of the band to where the floor starts. */
  before: readonly Point[];
  /** Up to the last station. The others stand on it at equal distances. */
  through: readonly Point[];
  /** From there to the lower edge. */
  after: readonly Point[];
};

const STEP = 4;

/** Eases from 0 to 1 while `value` goes between the two. */
export function ease(from: number, to: number, value: number): number {
  const part = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return part * part * (3 - 2 * part);
}

type Swing = {
  height: number;
  /** How far it goes to each side. */
  by?: number;
  /** How long it takes to leave the middle, and to come back to it. */
  into?: number;
  out?: number;
};

/** The double swing that the trail has on all floors, by height. */
function swing({ height, by = 48, into = 0, out = 0 }: Swing) {
  return (y: number) =>
    CENTER +
    by *
      (into > 0 ? ease(0, into, y) : 1) *
      (out > 0 ? 1 - ease(height - out, height, y) : 1) *
      Math.sin(((height - y) / height) * 4 * Math.PI);
}

export function goDown(from: number, to: number, getX: (y: number) => number) {
  const steps = Math.ceil((to - from) / STEP);
  return Array.from({ length: steps + 1 }, (_, index): Point => {
    const y = from + ((to - from) * index) / steps;
    return { x: getX(y), y };
  });
}

type Corner = readonly [x: number, y: number];

/** A Bézier curve: from the first point to the last one. */
export function bend(a: Corner, b: Corner, c: Corner, d: Corner): Point[] {
  const steps = 40;
  return Array.from({ length: steps + 1 }, (_, index): Point => {
    const t = index / steps;
    const mix = (axis: 0 | 1) =>
      (1 - t) ** 3 * a[axis] +
      3 * (1 - t) ** 2 * t * b[axis] +
      3 * (1 - t) * t ** 2 * c[axis] +
      t ** 3 * d[axis];
    return { x: mix(0), y: mix(1) };
  });
}

/** The same way in steps of one length, so that a share of it is a distance. */
export function walkAlong(...pieces: (readonly Point[])[]): Point[] {
  const corners = pieces.flat();
  const walked = [corners[0]];
  let left = STEP;
  for (const [index, to] of corners.entries()) {
    if (index === 0) continue;
    let from = corners[index - 1];
    let distance = Math.hypot(to.x - from.x, to.y - from.y);
    while (distance >= left) {
      const part = left / distance;
      from = {
        x: from.x + (to.x - from.x) * part,
        y: from.y + (to.y - from.y) * part,
      };
      walked.push(from);
      distance -= left;
      left = STEP;
    }
    left -= distance;
  }
  return [...walked, corners.at(-1)!];
}

/** Each piece takes as many of the stations as it says, however long it is. */
function divide(
  pieces: readonly (readonly [points: Point[], stations: number])[],
): Point[] {
  return pieces.flatMap(([points, stations], index) => {
    const way = walkAlong(points);
    const steps = stations * 10;
    return Array.from({ length: steps + 1 }, (_, step) =>
      getPointAlong(way, step / steps),
    ).slice(index === 0 ? 0 : 1);
  });
}

const lower = (points: readonly Point[], by: number): Point[] =>
  points.map(({ x, y }) => ({ x, y: y + by }));

const middle = (y: number): Point => ({ x: CENTER, y });

/** For a trail that has one place at each height. */
function makeSwing(
  getX: (y: number) => number,
  height: number,
  [first, last]: readonly [first: number, last: number],
): Trail {
  return {
    before: goDown(0, first, getX),
    through: walkAlong(goDown(first, last, getX)),
    after: goDown(last, height, getX),
  };
}

/** Where the left end of a stair is, and which way they lead. */
type Stair = Point & { isGoingRight: boolean };
export const STAIR_WIDTH = 34;
export const STAIRS: Stair[] = [];

/** Down some stairs, down a longer flight the other way, and to the gate. */
const STAIR_CORNERS = (() => {
  const corners = [middle(0), middle(74)];
  for (const [count, side, rise] of [
    [4, 1, 24],
    [8, -1, 25],
    [4, 1, 24],
  ] as const) {
    for (let step = 0; step < count; step++) {
      const { x, y } = corners.at(-1)!;
      const next = x + side * STAIR_WIDTH;
      STAIRS.push({ x: Math.min(x, next), y, isGoingRight: side === 1 });
      corners.push({ x: next, y }, { x: next, y: y + rise });
    }
  }
  return corners;
})();

/** Where the walls of the trench meet. */
export const TRENCH_TIP = 600;

/** Half the width of the trench: as wide as Mt. Fuji, upside down. */
export function getTrenchHalfWidth(y: number): number {
  const up = Math.max(0, (TRENCH_TIP - y) / 400);
  return 26 + 96 * up + 130 * up * up;
}

/** It gets narrower with the trench, and leaves through the gate at its tip. */
function getTrenchX(y: number): number {
  if (y >= TRENCH_TIP) return CENTER;
  const by =
    Math.min(48, getTrenchHalfWidth(y) * 0.5) * (1 - ease(530, TRENCH_TIP, y));
  return CENTER + by * Math.sin((1 - y / TRENCH_TIP) * 4 * Math.PI);
}

const DRAGON_HEIGHT = 660;
/** The dragon lies along the trail, from where it meets it to its head. */
export const DRAGON_BACK = { from: 40, to: 512 };
export const getDragonX = swing({ height: DRAGON_HEIGHT, by: 86 });
const PEARL_Y = 596;
export const PEARL: Point = { x: getDragonX(PEARL_Y), y: PEARL_Y };

/** On top of the stone that keeps the catfish still. */
const STONE_Y = 398;
const getCatfishX = swing({ height: STONE_Y });

/** From the pearl one long bend into the whirlpool, over the edge of the band. */
const [INTO_WHIRLPOOL, OUT_OF_WHIRLPOOL] = (() => {
  const turn = STONE_Y / 8;
  const x = getCatfishX(turn);
  const points = bend(
    [PEARL.x, PEARL.y],
    [PEARL.x - 3, PEARL.y + 62],
    [x, DRAGON_HEIGHT + turn - 74],
    [x, DRAGON_HEIGHT + turn],
  );
  const next = points.findIndex(({ y }) => y > DRAGON_HEIGHT);
  const [from, to] = [points[next - 1], points[next]];
  const part = (DRAGON_HEIGHT - from.y) / (to.y - from.y);
  const edge = { x: from.x + (to.x - from.x) * part, y: DRAGON_HEIGHT };
  return [
    [...points.slice(0, next), edge],
    [
      ...lower([edge, ...points.slice(next)], -DRAGON_HEIGHT),
      ...goDown(turn, 88, getCatfishX),
    ],
  ];
})();

/** Around the little shrine to its door. */
const SHRINE_DOOR = middle(752);
const getRootsX = swing({ height: 720, into: 110 });

/** How much deeper the station is than the mouth of its tunnel. */
export const TUNNEL_HEIGHT = 46;
const PLATFORM_Y = 612 + TUNNEL_HEIGHT;
const TRAIN_X = 96;
const getRailX = swing({ height: 720, into: 150 });

/** Below the station the rails turn once around and run in from the left. */
const RAILS_TO_PLATFORM = (() => {
  const from = { x: getRailX(400), y: 400 };
  const lean = (from.x - getRailX(396)) / 4;
  return lower(
    [
      ...goDown(120, 400, getRailX),
      ...bend(
        [from.x, from.y],
        [from.x + lean * 78, from.y + 78],
        [TRAIN_X - 172, 612],
        [TRAIN_X, 612],
      ),
    ],
    TUNNEL_HEIGHT,
  );
})();

/** The middle of the rails, on to where they leave on the right. */
export const RAILS: readonly Point[] = walkAlong(
  lower(goDown(12, 120, getRailX), TUNNEL_HEIGHT),
  RAILS_TO_PLATFORM,
  [{ x: MAP_WIDTH + 4, y: PLATFORM_Y }],
);

/** Out of the gate of the palace, and straight down into the hole at the end. */
export const getShipX = swing({ height: 680, into: 110, out: 86 });

export const TRAILS: Record<HiddenFloor, Trail> = {
  ship: makeSwing(getShipX, 680, [80, 590]),
  ruins: {
    before: STAIR_CORNERS.slice(0, 4),
    through: walkAlong(STAIR_CORNERS.slice(3), [middle(610)]),
    after: [middle(610), middle(700)],
  },
  deep: makeSwing(swing({ height: 600, into: 110 }), 600, [80, 510]),
  volcano: makeSwing(swing({ height: 620 }), 620, [80, 510]),
  trench: makeSwing(getTrenchX, 676, [110, 576]),
  dragon: {
    before: [
      ...bend([CENTER, 0], [CENTER, 18], [168, 14], [getDragonX(40), 40]),
      ...goDown(DRAGON_BACK.from, 74, getDragonX),
    ],
    // No station is on its head: one is at the neck, the next at the mouth.
    through: divide([
      [goDown(74, 442, getDragonX), 8],
      [goDown(442, 566, getDragonX), 1],
      [goDown(566, PEARL_Y, getDragonX), 1],
    ]),
    after: INTO_WHIRLPOOL,
  },
  catfish: {
    before: OUT_OF_WHIRLPOOL,
    through: walkAlong(goDown(88, STONE_Y, getCatfishX)),
    after: [],
  },
  roots: {
    before: goDown(24, 40, getRootsX),
    through: walkAlong(
      goDown(40, 618, getRootsX),
      bend(
        [getRootsX(618), 618],
        [getRootsX(618) + (getRootsX(618) - getRootsX(614)) * 9, 654],
        [262, 664],
        [262, 700],
      ),
      bend([262, 700], [262, 734], [236, 752], [CENTER, 752]),
    ),
    after: [SHRINE_DOOR, middle(790)],
  },
  terminus: {
    before: [middle(0), ...lower(goDown(0, 120, getRailX), TUNNEL_HEIGHT)],
    through: walkAlong(RAILS_TO_PLATFORM),
    after: [],
  },
};

/** The point that lies this share of the way along, from 0 to 1. */
export function getPointAlong(points: readonly Point[], part: number): Point {
  const place = Math.min(1, Math.max(0, part)) * (points.length - 1);
  const from = points[Math.floor(place)];
  const to = points[Math.ceil(place)];
  const rest = place - Math.floor(place);
  return {
    x: from.x + (to.x - from.x) * rest,
    y: from.y + (to.y - from.y) * rest,
  };
}

/** The first share of the way, ending where `getPointAlong` is. */
export function getWayTo(points: readonly Point[], part: number): Point[] {
  const place = Math.min(1, Math.max(0, part)) * (points.length - 1);
  return [
    ...points.slice(0, Math.floor(place) + 1),
    getPointAlong(points, part),
  ];
}

export function toPath(points: readonly Point[]): string {
  return points
    .map(
      ({ x, y }, index) =>
        `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`,
    )
    .join("");
}
