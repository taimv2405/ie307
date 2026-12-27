/** What the dragon does when nobody has done anything for a while. */
export type IdleAct = "grooming" | "reading";

export const ACT_MS: Record<IdleAct, number> = {
  grooming: 3900,
  reading: 8430,
};

type Key = readonly [ms: number, value: number];
/** Where something is at certain moments. In between it speeds up and slows down. */
export type Track = readonly Key[];
/** The middle of something, on the grid of the drawings, and its turn in degrees. */
type Way = { x: Track; y: Track; turn: Track };
type ArmWay = Way & {
  /** How much of the paw on the edge of the card is gone, from 0 to 1. */
  gone: Track;
};

export type Moves = {
  /** Turn of the head around its neck, in degrees. */
  head: Track;
  /** How far its eye is shut, from 0 to 1. */
  shut: Track;
  /** The arm with the book, further away from us than the other one. */
  far: ArmWay;
  near: ArmWay;
  book: Way;
  /** From 0 to 1 and back while a page is turned. */
  page: Track;
  glasses: Way;
  /**
   * How much we see of the lens on the far side, from 0 to 1: all of it in the
   * paw, and none of it behind the nose.
   */
  otherLens: Track;
  /** Whether the glasses are on its nose, 0 or 1. */
  worn: Track;
  /** How far the eye behind them has moved. */
  look: { x: Track; y: Track };
};

/** Where those are when it does nothing: below the edge of the card. */
export const AT_REST = {
  far: { x: -156, y: 131 },
  near: { x: -42, y: 133 },
  book: { x: -346, y: 140 },
  glasses: { x: -42, y: 100 },
} as const;

export function follow(track: Track, ms: number) {
  "worklet";
  let next = 0;
  while (next < track.length && track[next][0] <= ms) next++;
  if (next === 0) return track[0][1];
  if (next === track.length) return track[next - 1][1];
  const [from, start] = track[next - 1];
  const [to, end] = track[next];
  const t = (ms - from) / (to - from);
  return start + (end - start) * t * t * (3 - 2 * t);
}

const SCRATCH_FROM = 600;
const STROKE_MS = 125;

/** Back and forth between two values, as often as it scratches. */
function strokes(first: number, second: number): Key[] {
  return Array.from({ length: 10 }, (_, i) => [
    SCRATCH_FROM + i * STROKE_MS,
    i % 2 ? second : first,
  ]);
}

const still = (value: number): Track => [[0, value]];
const stay = ({ x, y }: { x: number; y: number }): Way => ({
  x: still(x),
  y: still(y),
  turn: still(0),
});

/** Scratches behind its horns, then washes its face twice, like a cat. */
const GROOMING: Moves = {
  head: [
    [180, 0],
    ...strokes(5, 4),
    [1980, 1],
    [2460, -5],
    [2780, 0],
    [3260, -5],
    [3800, 0],
  ],
  shut: [
    [360, 0],
    [460, 1],
    [3540, 1],
    [3660, 0],
  ],
  far: { ...stay(AT_REST.far), gone: still(0) },
  near: {
    x: [
      [0, AT_REST.near.x],
      [160, 108],
      ...strokes(126, 104),
      [1980, 24],
      [2460, -148],
      [2780, -6],
      [3260, -148],
      [3640, AT_REST.near.x],
    ],
    y: [
      [0, AT_REST.near.y],
      [160, 80],
      ...strokes(-196, -174),
      [1980, -212],
      [2460, -84],
      [2780, -204],
      [3260, -82],
      [3640, AT_REST.near.y],
    ],
    turn: [
      [0, 0],
      [160, 10],
      ...strokes(11, 5),
      [1980, -2],
      [2460, -10],
      [2780, -2],
      [3260, -10],
      [3640, 0],
    ],
    gone: [
      [0, 0],
      [140, 1],
      [3600, 1],
      [3740, 0],
    ],
  },
  book: stay(AT_REST.book),
  page: still(0),
  glasses: stay(AT_REST.glasses),
  otherLens: still(1),
  worn: still(0),
  look: { x: still(0), y: still(0) },
};

/**
 * Reaches for its book below the edge, puts its glasses on, reads for five
 * seconds, and puts both away again.
 */
const READING: Moves = {
  head: [
    [60, 0],
    [600, -6.5],
    [820, -6.5],
    [1300, 0],
    [1740, -2.5],
    [3180, -3],
    [5080, -2],
    [5580, -3],
    [7640, -2.5],
    [8180, 0],
  ],
  shut: [
    [5160, 0],
    [5230, 1],
    [5330, 1],
    [5420, 0],
  ],
  far: {
    // Down first, and to the side where nobody sees it.
    x: [
      [140, AT_REST.far.x],
      [680, -402],
      [8200, -402],
      [8300, AT_REST.far.x],
    ],
    y: [
      [140, AT_REST.far.y],
      [680, 225],
      [820, 225],
      [1400, -33],
      [7760, -33],
      [8200, 225],
      [8300, AT_REST.far.y],
    ],
    turn: [
      [140, 0],
      [680, -15],
      [8200, -15],
      [8300, 0],
    ],
    gone: [
      [0, 0],
      [140, 1],
      [8230, 1],
      [8370, 0],
    ],
  },
  near: {
    x: [
      [1240, AT_REST.near.x],
      [1400, 39],
      [1840, 24],
      [2120, 24],
      [2600, 6],
      [2800, 6],
      [3180, AT_REST.near.x],
      [7120, AT_REST.near.x],
      [7260, 50],
      [7580, 6],
      [7640, 6],
      [8080, 39],
      [8140, AT_REST.near.x],
    ],
    y: [
      [1240, AT_REST.near.y],
      [1400, 109],
      [1840, -56],
      [2120, -56],
      [2600, -112],
      [2800, -112],
      [3180, AT_REST.near.y],
      [7120, AT_REST.near.y],
      [7260, 100],
      [7580, -112],
      [7640, -112],
      [8080, 109],
      [8140, AT_REST.near.y],
    ],
    turn: [
      [1240, 0],
      [1400, 8],
      [2600, 6],
      [2800, 6],
      [3180, 0],
      [7120, 0],
      [7260, 8],
      [7580, 6],
      [8080, 6],
      [8140, 0],
    ],
    gone: [
      [1240, 0],
      [1380, 1],
      [3140, 1],
      [3280, 0],
      [7120, 0],
      [7260, 1],
      [8100, 1],
      [8240, 0],
    ],
  },
  book: {
    x: still(AT_REST.book.x),
    y: [
      [820, AT_REST.book.y],
      [1400, -118],
      [7760, -118],
      [8200, AT_REST.book.y],
    ],
    turn: [
      [820, 0],
      [1400, -10],
      [7760, -10],
      [8200, 0],
    ],
  },
  page: [
    [5080, 0],
    [5330, 1],
    [5580, 0],
  ],
  glasses: {
    x: [
      [1400, AT_REST.glasses.x],
      [1840, -57],
      [2120, -57],
      [2600, -75],
      [7640, -75],
      [8080, AT_REST.glasses.x],
    ],
    y: [
      [1400, AT_REST.glasses.y],
      [1840, -65],
      [2120, -65],
      [2600, -121],
      [7640, -121],
      [8080, AT_REST.glasses.y],
    ],
    // They hang from the paw until they are on the nose.
    turn: [
      [1240, 0],
      [1400, -16],
      [1840, -7],
      [2120, -7],
      [2600, 0],
      [7640, 0],
      [8080, -16],
      [8140, 0],
    ],
  },
  otherLens: [
    [2240, 1],
    [2600, 0],
    [7640, 0],
    [7830, 1],
  ],
  worn: [
    [2600, 0],
    [2601, 1],
    [7640, 1],
    [7641, 0],
  ],
  // Along the lines of two pages.
  look: {
    x: [
      [2601, 0],
      [2880, -10],
      [3530, 0],
      [3660, -10],
      [4310, 0],
      [4440, -10],
      [5080, 0],
      [5260, -10],
      [5580, -10],
      [6230, 0],
      [6360, -10],
      [7010, 0],
      [7140, -10],
      [7400, 0],
    ],
    y: [
      [2601, 0],
      [2880, 2],
      [3530, 2],
      [3660, 5],
      [4310, 5],
      [4440, 7],
      [5080, 7],
      [5260, 2],
      [6230, 2],
      [6360, 5],
      [7010, 5],
      [7140, 6],
      [7400, 0],
    ],
  },
};

export const ACTS: Record<IdleAct, Moves> = {
  grooming: GROOMING,
  reading: READING,
};
