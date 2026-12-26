import {
  CLIMB_RULES,
  CLIMB_STATIONS,
  type ClimbFloor,
  type ClimbSpot,
} from "@ie307/contracts";

/** The map is drawn this wide and scaled to the screen. */
export const MAP_WIDTH = 390;
const CENTER = MAP_WIDTH / 2;

type Range = readonly [from: number, to: number];

export type FloorBand = {
  height: number;
  /** Where the first and the last station are. */
  stations: Range;
  /** Where the name is, on the left. */
  labelTop: number;
  /** Room for other learners beside the trail. */
  left: Range;
  right: Range;
};

export const FLOOR_BANDS: Record<ClimbFloor, FloorBand> = {
  river: {
    height: 580,
    stations: [500, 80],
    labelTop: 434,
    left: [40, 400],
    right: [40, 540],
  },
  clouds: {
    height: 560,
    stations: [480, 80],
    labelTop: 414,
    left: [40, 380],
    right: [40, 520],
  },
  fuji: {
    height: 650,
    stations: [520, 186],
    labelTop: 34,
    left: [176, 590],
    right: [176, 590],
  },
  reef: {
    height: 560,
    stations: [80, 480],
    labelTop: 128,
    left: [250, 520],
    right: [40, 520],
  },
  palace: {
    height: 600,
    stations: [70, 400],
    labelTop: 124,
    left: [246, 440],
    right: [40, 440],
  },
};

/** From the top of the sky to the bottom of the sea. */
export const BANDS = [
  { id: "secret", height: 190 },
  { id: "moon", height: 270 },
  { id: "river", height: FLOOR_BANDS.river.height },
  { id: "clouds", height: FLOOR_BANDS.clouds.height },
  { id: "fuji", height: FLOOR_BANDS.fuji.height },
  { id: "reef", height: FLOOR_BANDS.reef.height },
  { id: "palace", height: FLOOR_BANDS.palace.height },
] as const;
export type Band = (typeof BANDS)[number];
export type BandId = Band["id"];

export const MAP_HEIGHT = BANDS.reduce((sum, { height }) => sum + height, 0);

/** How far down the map a band starts. */
export function getBandTop(id: BandId): number {
  const index = BANDS.findIndex((band) => band.id === id);
  return BANDS.slice(0, index).reduce((sum, { height }) => sum + height, 0);
}

const SWING = 48;
const WAVES = 2;

export const FUJI_SUMMIT = 178;

/** Half the width of the mountain at this height. */
export function getFujiHalfWidth(y: number): number {
  const down = Math.max(0, (y - FUJI_SUMMIT) / 400);
  return 24 + 96 * down + 130 * down * down;
}

/** The trail meets the middle at the edges of a band, so that bands join. */
function getTrailX(id: BandId, y: number): number {
  const { height } = BANDS.find((band) => band.id === id)!;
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

export type Point = { x: number; y: number };

/** Where someone with these points stands. Points over the top wait there. */
export function getSpotPoint({ floor, points }: ClimbSpot): Point {
  const part = Math.min(1, points / CLIMB_RULES[floor].points);
  const [first, last] = FLOOR_BANDS[floor].stations;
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

export function getTrailPath(id: BandId, fromY: number, toY: number): string {
  const steps = Math.max(1, Math.ceil(Math.abs(toY - fromY) / STEP));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const y = fromY + ((toY - fromY) * index) / steps;
    return `${index === 0 ? "M" : "L"}${getTrailX(id, y).toFixed(1)} ${y.toFixed(1)}`;
  }).join("");
}
