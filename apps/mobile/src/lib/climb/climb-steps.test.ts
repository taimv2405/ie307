import type { ClimbResponse } from "@ie307/contracts";

import {
  getFloorState,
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
  expect(getFloorState(inTheClouds, "palace")).toBe("locked");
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
