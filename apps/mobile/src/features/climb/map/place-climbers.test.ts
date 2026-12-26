import { CLIMB_FLOORS, CLIMB_RULES } from "@ie307/contracts";

import {
  BANDS,
  FLOOR_BANDS,
  getSpotPoint,
  getTrailPath,
  MAP_WIDTH,
} from "./bands";
import { CHIP_GAP, placeClimbers } from "./place-climbers";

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

it("joins the trails of neighbouring floors", () => {
  for (const { id, height } of BANDS) {
    const path = getTrailPath(id, 0, height);
    expect(path.startsWith(`M${(MAP_WIDTH / 2).toFixed(1)} 0.0`)).toBe(true);
    expect(path.endsWith(`L${(MAP_WIDTH / 2).toFixed(1)} ${height}.0`)).toBe(
      true,
    );
  }
});

it("climbs up to the sky and down to the sea", () => {
  const getHeights = (floor: "clouds" | "reef") =>
    [0, 120, 240, 999].map((points) => getSpotPoint({ floor, points }).y);
  expect(getHeights("clouds")).toEqual([480, 280, 80, 80]);
  expect(getHeights("reef")).toEqual([80, 280, 480, 480]);
});
