import {
  CLIMB_FLOORS,
  CLIMB_LANTERNS,
  CLIMB_RULES,
  CLIMB_STATIONS,
  type ClimbFloor,
  type ClimbLantern,
  type ClimbResponse,
  getFloorBefore,
  getFloorsAfter,
  getStation,
  isHiddenFloor,
} from "@ie307/contracts";

/** What the learner does next; the lanterns come before the last points. */
export type NextStep =
  | { kind: "lantern"; lantern: ClimbLantern; missing: number }
  | { kind: "points"; missing: number }
  | { kind: "gate" };

type Progress = Pick<ClimbResponse, "floor" | "points" | "lanterns" | "floors">;

export function getNextStep(climb: Progress): NextStep {
  if (isCleared(climb, climb.floor)) return { kind: "gate" };
  const rule = CLIMB_RULES[climb.floor];
  for (const lantern of CLIMB_LANTERNS) {
    const missing = rule.lanterns[lantern] - climb.lanterns[lantern];
    if (missing > 0) return { kind: "lantern", lantern, missing };
  }
  const missing = rule.points - climb.points;
  return missing > 0 ? { kind: "points", missing } : { kind: "gate" };
}

/**
 * `open` is a floor that the learner may enter for the first time, and `next`
 * one whose gate they are working on.
 */
export type FloorState =
  "cleared" | "current" | "visited" | "open" | "next" | "locked";

export function getFloorState(climb: Progress, floor: ClimbFloor): FloorState {
  if (isCleared(climb, floor)) return "cleared";
  if (climb.floor === floor) return "current";
  if (climb.floors.some((visited) => visited.floor === floor)) return "visited";
  if (getOpenFloors(climb).includes(floor)) return "open";
  return getFloorBefore(floor) === climb.floor ? "next" : "locked";
}

/** Every floor they have been on, and any behind an open gate. */
export function canGoTo(climb: Progress, floor: ClimbFloor): boolean {
  if (floor === climb.floor) return false;
  const state = getFloorState(climb, floor);
  return state !== "next" && state !== "locked";
}

export function isCleared(
  { floors }: Pick<Progress, "floors">,
  floor: ClimbFloor,
): boolean {
  return floors.some((visited) => visited.floor === floor && visited.isCleared);
}

/** Floors whose gate stands open for the learner now. */
export function getOpenFloors(climb: Progress): ClimbFloor[] {
  const isThroughHere = getNextStep(climb).kind === "gate";
  return [
    ...(isThroughHere ? getFloorsAfter(climb.floor) : []),
    ...climb.floors.flatMap(({ floor, isCleared: isBehind }) =>
      isBehind && floor !== climb.floor ? getFloorsAfter(floor) : [],
    ),
  ].filter((floor) => floor !== climb.floor && !isCleared(climb, floor));
}

/**
 * Floors that the learner may know about. Those below the palace are a secret
 * until the gate in front of them opens.
 */
export function getKnownFloors(climb: Progress): ClimbFloor[] {
  const open = getOpenFloors(climb);
  return CLIMB_FLOORS.filter(
    (floor) =>
      !isHiddenFloor(floor) ||
      floor === climb.floor ||
      open.includes(floor) ||
      climb.floors.some((visited) => visited.floor === floor),
  );
}

/** How far it is from the last station to the next one, from 0 to 1. */
export function getStationProgress(floor: ClimbFloor, points: number) {
  const step = CLIMB_RULES[floor].points / CLIMB_STATIONS;
  const station = getStation(floor, points);
  if (station >= CLIMB_STATIONS) return { station, part: 1, missing: 0 };
  const inside = points - station * step;
  return {
    station,
    part: inside / step,
    missing: Math.ceil(step - inside),
  };
}
