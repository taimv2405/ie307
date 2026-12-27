import {
  CLIMB_FLOORS,
  CLIMB_ROUTES,
  CLIMB_RULES,
  type ClimbFloor,
  type ClimbResponse,
} from "@ie307/contracts";

import {
  canGoTo,
  getFloorState,
  getKnownFloors,
  getNextStep,
  getOpenFloors,
  getStationProgress,
} from "./climb-steps";

type Progress = Pick<ClimbResponse, "floor" | "points" | "lanterns" | "floors">;

const atFuji = (points: number, lanterns = [3, 1, 2]): Progress => ({
  floor: "fuji",
  points,
  lanterns: { duel: lanterns[0], study: lanterns[1], bond: lanterns[2] },
  floors: [{ floor: "fuji", points, isCleared: false }],
});

it("asks for the lanterns first, then for points", () => {
  expect(getNextStep(atFuji(130, [1, 0, 0]))).toEqual({
    kind: "lantern",
    lantern: "duel",
    missing: 2,
  });
  expect(getNextStep(atFuji(90))).toEqual({ kind: "points", missing: 30 });
  expect(getNextStep(atFuji(120))).toEqual({ kind: "gate" });
});

it("opens both ways at the summit, and keeps the other one open", () => {
  expect(getOpenFloors(atFuji(119))).toEqual([]);
  expect(getOpenFloors(atFuji(120))).toEqual(["clouds", "reef"]);

  const inTheClouds: Progress = {
    floor: "clouds",
    points: 10,
    lanterns: { duel: 0, study: 0, bond: 0 },
    floors: [
      { floor: "fuji", points: 120, isCleared: true },
      { floor: "clouds", points: 10, isCleared: false },
    ],
  };
  expect(getOpenFloors(inTheClouds)).toEqual(["reef"]);
  expect(getFloorState(inTheClouds, "fuji")).toBe("cleared");
  expect(getFloorState(inTheClouds, "clouds")).toBe("current");
  expect(getFloorState(inTheClouds, "river")).toBe("next");
  expect(getFloorState(inTheClouds, "reef")).toBe("open");
  expect(getFloorState(inTheClouds, "palace")).toBe("locked");
});

it("lets them go to every floor they have been on, and through open gates", () => {
  const backAtFuji: Progress = {
    floor: "fuji",
    points: 120,
    lanterns: { duel: 0, study: 0, bond: 0 },
    floors: [
      { floor: "fuji", points: 120, isCleared: true },
      { floor: "reef", points: 240, isCleared: true },
      { floor: "palace", points: 10, isCleared: false },
    ],
  };
  const goals = CLIMB_FLOORS.filter((floor) => canGoTo(backAtFuji, floor));
  expect(goals).toEqual(["clouds", "reef", "palace"]);
  expect(canGoTo(atFuji(40), "reef")).toBe(false);
});

/** On the way down, with every floor before this one behind them. */
function under(floor: ClimbFloor, isGateOpen: boolean): Progress {
  const { points, lanterns } = CLIMB_RULES[floor];
  const way = CLIMB_ROUTES.sea as readonly ClimbFloor[];
  return {
    floor,
    points: isGateOpen ? points : points - 1,
    lanterns,
    floors: way.slice(0, way.indexOf(floor) + 1).map((behind) => ({
      floor: behind,
      points: CLIMB_RULES[behind].points,
      isCleared: behind !== floor,
    })),
  };
}

it("keeps each floor below the palace a secret until its gate opens", () => {
  const open = ["fuji", "clouds", "river", "reef", "palace"];
  expect(getKnownFloors(under("fuji", false))).toEqual(open);
  expect(getKnownFloors(under("palace", false))).toEqual(open);
  expect(getKnownFloors(under("palace", true))).toEqual([...open, "ship"]);
  expect(getFloorState(under("palace", true), "ship")).toBe("open");

  // Nor does the ship tell what comes after it.
  expect(getKnownFloors(under("ship", false))).toEqual([...open, "ship"]);
  expect(getKnownFloors(under("ship", true))).toEqual([
    ...open,
    "ship",
    "ruins",
  ]);
  expect(getKnownFloors(under("terminus", false))).toHaveLength(14);
});

it("measures the way to the next station", () => {
  expect(getStationProgress("fuji", 0)).toEqual({
    station: 0,
    part: 0,
    missing: 12,
  });
  expect(getStationProgress("clouds", 60)).toEqual({
    station: 2,
    part: 0.5,
    missing: 12,
  });
  expect(getStationProgress("fuji", 500)).toMatchObject({
    station: 10,
    missing: 0,
  });
});
