import {
  CLIMB_FLOORS,
  CLIMB_RULES,
  HIDDEN_FLOORS,
  isHiddenFloor,
} from "@ie307/contracts";

import {
  FLOOR_BANDS,
  getBandHeight,
  getBands,
  getFloorBelow,
  getSpotPoint,
  getTrailPath,
} from "./bands";
import { CHIP_GAP, placeClimbers } from "./place-climbers";
import { MAP_WIDTH, type Point } from "./trails";

const climber = (id: number, points: number, isFriend = true) => ({
  id,
  points,
  isFriend,
});

describe("placeClimbers", () => {
  it.each(CLIMB_FLOORS)("keeps names on %s apart and on the map", (floor) => {
    const { points } = CLIMB_RULES[floor];
    const crowds = [
      [...Array(12).keys()].map((id) => climber(id, 0)),
      [...Array(12).keys()].map((id) => climber(id, points)),
      [...Array(12).keys()].map((id) => climber(id, (points * id) / 11)),
      [...Array(12).keys()].map((id) => climber(id, points / 2 + (id % 3))),
    ];
    for (const crowd of crowds) {
      const { placed, hiddenCount } = placeClimbers(floor, crowd, 0);
      expect(placed).toHaveLength(12);
      expect(hiddenCount).toBe(0);
      for (const side of ["left", "right"] as const) {
        const heights = placed
          .filter((entry) => entry.side === side)
          .map(({ y }) => y);
        const [from, to] = FLOOR_BANDS[floor][side];
        for (const [index, y] of heights.entries()) {
          expect(y).toBeGreaterThanOrEqual(from - 0.01);
          expect(y).toBeLessThanOrEqual(to + 0.01);
          if (index > 0) {
            expect(y - heights[index - 1]).toBeGreaterThan(CHIP_GAP - 0.01);
          }
        }
      }
    }
  });

  it("leaves someone alone at their own height", () => {
    const { placed } = placeClimbers("clouds", [climber(1, 120)], null);
    expect(placed[0].y).toBeCloseTo(placed[0].spot.y);
  });

  it("shows friends before others and counts the rest", () => {
    const strangers = [...Array(10).keys()].map((id) => climber(id, 60, false));
    const friends = [...Array(5).keys()].map((id) => climber(100 + id, 5));
    const { placed, hiddenCount } = placeClimbers(
      "fuji",
      [...strangers, ...friends],
      60,
    );
    expect(placed.filter(({ climber: { isFriend } }) => isFriend)).toHaveLength(
      5,
    );
    expect(hiddenCount).toBe(3);
  });
});

const toPoints = (path: string): Point[] =>
  [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({
    x: Number(x),
    y: Number(y),
  }));

/** Where the line through two points crosses the edge of a band. */
const crossAt = (edge: number, [a, b]: Point[]) =>
  a.x + ((b.x - a.x) * (edge - a.y)) / (b.y - a.y);

describe("the trail", () => {
  it("goes on from one floor to the next", () => {
    for (const floor of CLIMB_FLOORS) {
      const below = getFloorBelow(floor);
      // Down to the roots it is out of sight, behind the catfish.
      if (!below || below === "roots") continue;
      const out = toPoints(getTrailPath(floor)).slice(-2);
      const into = toPoints(getTrailPath(below)).slice(0, 2);
      const gap = crossAt(getBandHeight(floor), out) - crossAt(0, into);
      expect([floor, Math.abs(gap) < 1]).toEqual([floor, true]);
    }
  });

  it.each(CLIMB_FLOORS)("stays on the map on %s", (floor) => {
    for (const { x } of toPoints(getTrailPath(floor))) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(MAP_WIDTH);
    }
  });
});

describe("getBands", () => {
  const open = CLIMB_FLOORS.filter((floor) => !isHiddenFloor(floor));

  it("ends in the dark below the last floor that is known", () => {
    const bands = getBands([...open, "ship"]);
    expect(bands.at(-2)).toMatchObject({ id: "ship" });
    expect(bands.at(-1)).toMatchObject({ id: "depths", under: "ship" });
    for (const floor of HIDDEN_FLOORS.slice(1)) {
      expect(bands.map(({ id }) => id)).not.toContain(floor);
    }
  });

  it("has nothing below the last floor", () => {
    expect(getBands(CLIMB_FLOORS).at(-1)).toMatchObject({ id: "terminus" });
  });
});

it("climbs up to the sky and down to the sea", () => {
  const getHeights = (floor: "clouds" | "reef") =>
    [0, 120, 240, 999].map((points) => getSpotPoint({ floor, points }).y);
  expect(getHeights("clouds")).toEqual([480, 280, 80, 80]);
  expect(getHeights("reef")).toEqual([80, 280, 480, 480]);
});
