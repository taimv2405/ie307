import {
  CLIMB_LANTERNS,
  CLIMB_RULES,
  CLIMB_STATIONS,
  type ClimbFloor,
  type ClimbLantern,
  type ClimbResponse,
  getFloorBefore,
  getFloorsAfter,
  getStation,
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

export type FloorState = "cleared" | "current" | "visited" | "next" | "locked";

/** `next` is a floor whose gate the learner is working on. */
export function getFloorState(climb: Progress, floor: ClimbFloor): FloorState {
  if (isCleared(climb, floor)) return "cleared";
  if (climb.floor === floor) return "current";
  if (climb.floors.some((visited) => visited.floor === floor)) return "visited";
  return getFloorBefore(floor) === climb.floor ? "next" : "locked";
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
