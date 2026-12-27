import {
  CLIMB_ROUTES,
  CLIMB_RULES,
  CLIMB_STATIONS,
  type ClimbFloor,
  type ClimbSpot,
  type HiddenFloor,
  isHiddenFloor,
} from "@ie307/contracts";

import {
  getPointAlong,
  getWayTo,
  MAP_WIDTH,
  type Point,
  toPath,
  TRAILS,
} from "./trails";

const CENTER = MAP_WIDTH / 2;

type Range = readonly [from: number, to: number];

export type FloorBand = {
  height: number;
  /** Where the name is, on the left. */
  labelTop: number;
  /** Room for other learners beside the trail. */
  left: Range;
  right: Range;
};

export const FLOOR_BANDS: Record<ClimbFloor, FloorBand> = {
  river: {
    height: 580,
    labelTop: 434,
    left: [40, 400],
    right: [40, 540],
  },
  clouds: {
    height: 560,
    labelTop: 414,
    left: [40, 380],
    right: [40, 520],
  },
  fuji: {
    height: 650,
    labelTop: 34,
    left: [176, 590],
    right: [176, 590],
  },
  reef: {
    height: 560,
    labelTop: 128,
    left: [250, 520],
    right: [40, 520],
  },
  palace: {
    height: 600,
    labelTop: 124,
    left: [246, 440],
    right: [40, 440],
  },
  ship: {
    height: 680,
    labelTop: 164,
    left: [286, 620],
    right: [60, 620],
  },
  ruins: {
    height: 700,
    labelTop: 128,
    left: [250, 600],
    right: [60, 600],
  },
  deep: {
    height: 600,
    labelTop: 152,
    left: [274, 540],
    right: [60, 540],
  },
  volcano: {
    height: 620,
    labelTop: 118,
    left: [240, 560],
    right: [60, 560],
  },
  trench: {
    height: 676,
    labelTop: 186,
    left: [308, 600],
    right: [60, 600],
  },
  dragon: {
    height: 660,
    labelTop: 196,
    left: [318, 600],
    right: [60, 600],
  },
  catfish: {
    height: 700,
    labelTop: 118,
    left: [240, 480],
    right: [60, 480],
  },
  roots: {
    height: 790,
    labelTop: 128,
    left: [250, 700],
    right: [60, 700],
  },
  terminus: {
    height: 770,
    labelTop: 184,
    left: [306, 500],
    right: [60, 500],
  },
};

/**
 * How far down the first and the last station are. The floors below the palace
 * have a trail of their own that tells.
 */
const STATIONS: Record<Exclude<ClimbFloor, HiddenFloor>, Range> = {
  river: [500, 80],
  clouds: [480, 80],
  fuji: [520, 186],
  reef: [80, 480],
  palace: [70, 400],
};

/** From the top of the sky to the bottom of the sea. */
export const FLOORS_DOWN = [
  "river",
  "clouds",
  ...CLIMB_ROUTES.sea,
] as const satisfies readonly ClimbFloor[];
const LAST_FLOOR = FLOORS_DOWN.at(-1)!;

const LOCKED_HEIGHTS = { secret: 190, moon: 270, depths: 260 } as const;
type LockedBandId = keyof typeof LOCKED_HEIGHTS;

export type BandId = ClimbFloor | LockedBandId;
export type Band =
  | { id: Exclude<BandId, "depths">; height: number }
  | {
      id: "depths";
      height: number;
      /** The last floor above it. */ under: ClimbFloor;
    };

const toBand = (id: Exclude<BandId, "depths">): Band => ({
  id,
  height: getBandHeight(id),
});

/**
 * The map of someone who knows these floors. It goes on into the dark below
 * the last one of them.
 */
export function getBands(known: readonly ClimbFloor[]): Band[] {
  const floors = FLOORS_DOWN.filter((floor) => known.includes(floor));
  const under = floors[floors.length - 1];
  const bands = (["secret", "moon", ...floors] as const).map(toBand);
  return under === LAST_FLOOR
    ? bands
    : [...bands, { id: "depths", height: LOCKED_HEIGHTS.depths, under }];
}

export function getBandHeight(id: BandId): number {
  return id === "secret" || id === "moon" || id === "depths"
    ? LOCKED_HEIGHTS[id]
    : FLOOR_BANDS[id].height;
}

/** How far down the map a floor starts. */
export function getBandTop(floor: ClimbFloor): number {
  return FLOORS_DOWN.slice(
    0,
    (FLOORS_DOWN as readonly ClimbFloor[]).indexOf(floor),
  ).reduce(
    (sum, above) => sum + FLOOR_BANDS[above].height,
    LOCKED_HEIGHTS.secret + LOCKED_HEIGHTS.moon,
  );
}

/** The floors right above and below one on the map. */
export function getFloorAbove(floor: ClimbFloor): ClimbFloor | null {
  const index = (FLOORS_DOWN as readonly ClimbFloor[]).indexOf(floor);
  return FLOORS_DOWN[index - 1] ?? null;
}

export function getFloorBelow(floor: ClimbFloor): ClimbFloor | null {
  const index = (FLOORS_DOWN as readonly ClimbFloor[]).indexOf(floor);
  return FLOORS_DOWN[index + 1] ?? null;
}

const SWING = 48;
const WAVES = 2;

export const FUJI_SUMMIT = 178;
/** The trail goes in under the roof of the palace and out through its door. */
const PALACE_DOOR = 540;

/** Half the width of the mountain at this height. */
export function getFujiHalfWidth(y: number): number {
  const down = Math.max(0, (y - FUJI_SUMMIT) / 400);
  return 24 + 96 * down + 130 * down * down;
}

/** The trail meets the middle at the edges of a band, so that bands join. */
function getTrailX(id: BandId, y: number): number {
  const height = getBandHeight(id);
  const swing =
    id === "fuji"
      ? y < FUJI_SUMMIT
        ? 13 + (SWING - 13) * (1 - y / FUJI_SUMMIT)
        : Math.min(SWING, getFujiHalfWidth(y) * 0.56)
      : SWING;
  return (
    CENTER + swing * Math.sin(((height - y) / height) * WAVES * 2 * Math.PI)
  );
}

/** Where someone with these points stands. Points over the top wait there. */
export function getSpotPoint({ floor, points }: ClimbSpot): Point {
  const part = Math.min(1, points / CLIMB_RULES[floor].points);
  if (isHiddenFloor(floor)) return getPointAlong(TRAILS[floor].through, part);
  const [first, last] = STATIONS[floor];
  const y = first + (last - first) * part;
  return { x: getTrailX(floor, y), y };
}

export function getStationPoint(floor: ClimbFloor, station: number): Point {
  return getSpotPoint({
    floor,
    points: (CLIMB_RULES[floor].points * station) / CLIMB_STATIONS,
  });
}

const STEP = 6;
/** A trail goes on over the edge, or its round end would show there. */
const OVER = 8;

function getPiece(id: BandId, fromY: number, toY: number): string {
  const steps = Math.max(1, Math.ceil(Math.abs(toY - fromY) / STEP));
  return toPath(
    Array.from({ length: steps + 1 }, (_, index) => {
      const y = fromY + ((toY - fromY) * index) / steps;
      return { x: getTrailX(id, y), y };
    }),
  );
}

const PALACE_WAY_OUT = toPath([
  { x: CENTER, y: PALACE_DOOR },
  { x: CENTER, y: FLOOR_BANDS.palace.height + OVER },
]);

/** On from the second point through the first one. */
function getPointOver(second: Point, first: Point): Point {
  const part = OVER / Math.hypot(first.x - second.x, first.y - second.y);
  return {
    x: first.x + (first.x - second.x) * part,
    y: first.y + (first.y - second.y) * part,
  };
}

/** From the upper edge to the first station, and maybe not all the way up. */
function getWayIn(floor: HiddenFloor): Point[] {
  const [first, second, ...rest] = TRAILS[floor].before;
  return [
    ...(first.y === 0 ? [getPointOver(second, first)] : []),
    first,
    second,
    ...rest,
  ];
}

/** The whole way through a band. */
export function getTrailPath(id: Exclude<BandId, "depths">): string {
  // The secret of the sky starts below its sign.
  if (id === "secret") return getPiece(id, 96, LOCKED_HEIGHTS.secret + OVER);
  if (id === "palace") {
    return getPiece(id, -OVER, STATIONS.palace[1]) + PALACE_WAY_OUT;
  }
  if (id === "moon" || !isHiddenFloor(id)) {
    return getPiece(id, -OVER, getBandHeight(id) + OVER);
  }
  const { through, after } = TRAILS[id];
  const [last, end] = after.slice(-2);
  return toPath([
    ...getWayIn(id),
    ...through,
    ...after,
    ...(end ? [getPointOver(last, end)] : []),
  ]);
}

/**
 * The part of it that is behind someone, all of it once they went `onward` to
 * the next floor. Fuji is left at its top for the sky and at its foot for the
 * sea.
 */
export function getWalkedPath(
  spot: ClimbSpot,
  onward: readonly ClimbFloor[],
): string {
  const { floor } = spot;
  if (floor === "fuji") {
    return getPiece(
      floor,
      onward.includes("reef")
        ? FLOOR_BANDS.fuji.height + OVER
        : STATIONS.fuji[0],
      onward.includes("clouds") ? -OVER : getSpotPoint(spot).y,
    );
  }
  if (onward.length > 0) return getTrailPath(floor);
  if (isHiddenFloor(floor)) {
    const part = spot.points / CLIMB_RULES[floor].points;
    return toPath([
      ...getWayIn(floor),
      ...getWayTo(TRAILS[floor].through, part),
    ]);
  }
  const [first, last] = STATIONS[floor];
  const start = first < last ? -OVER : FLOOR_BANDS[floor].height + OVER;
  return getPiece(floor, start, getSpotPoint(spot).y);
}

const LOCK_Y = 92;

/** Into the dark below a floor, as far as the lock. */
export function getDarkWay(from: ClimbFloor): { path: string; lock: Point } {
  const next = getFloorBelow(from);
  const { before, through } =
    TRAILS[next && isHiddenFloor(next) ? next : "ship"];
  const way = [...before, ...through].filter(({ y }) => y <= LOCK_Y);
  return { path: toPath(way), lock: way[way.length - 1] };
}
