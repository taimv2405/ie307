import type { ClimbFloor } from "@ie307/contracts";

import { FLOOR_BANDS, getSpotPoint } from "./bands";
import type { Point } from "./trails";

/** From the middle of one name to the middle of the next. */
export const CHIP_GAP = 46;
const MAX_ON_FLOOR = 12;

type Climbing = { points: number; isFriend: boolean };

export type Placed<T> = {
  climber: T;
  side: "left" | "right";
  /** The middle of the name; the trail may be a little higher or lower. */
  y: number;
  /** Where they stand on the trail. */
  spot: Point;
};

/**
 * Puts everyone on a floor beside their spot on the trail without covering
 * anyone. Those who do not fit are only counted; friends go first.
 */
export function placeClimbers<T extends Climbing>(
  floor: ClimbFloor,
  climbers: readonly T[],
  myPoints: number | null,
): { placed: Placed<T>[]; hiddenCount: number } {
  const band = FLOOR_BANDS[floor];
  const near = myPoints ?? Infinity;
  const shown = [...climbers]
    .sort(
      (a, b) =>
        Number(b.isFriend) - Number(a.isFriend) ||
        (near === Infinity
          ? b.points - a.points
          : Math.abs(a.points - near) - Math.abs(b.points - near)),
    )
    .slice(0, MAX_ON_FLOOR);

  const waiting = shown
    .map((climber) => ({
      climber,
      spot: getSpotPoint({ floor, points: climber.points }),
    }))
    .sort((a, b) => a.spot.y - b.spot.y);

  const columns = { left: [] as typeof waiting, right: [] as typeof waiting };
  const lowest = { left: -Infinity, right: -Infinity };
  for (const entry of waiting) {
    const moved = (side: "left" | "right") => {
      const [from, to] = band[side];
      if (columns[side].length >= Math.floor((to - from) / CHIP_GAP) + 1) {
        return Infinity;
      }
      const wanted = Math.min(to, Math.max(from, entry.spot.y));
      return Math.abs(Math.max(wanted, lowest[side]) - entry.spot.y);
    };
    const left = moved("left");
    const right = moved("right");
    const isLeft = left === right ? entry.spot.x < 195 : left < right;
    const side = isLeft ? "left" : "right";
    columns[side].push(entry);
    lowest[side] = Math.max(entry.spot.y, lowest[side]) + CHIP_GAP;
  }

  return {
    placed: (["left", "right"] as const).flatMap((side) => {
      const heights = spread(
        columns[side].map(({ spot }) => spot.y),
        band[side],
      );
      return columns[side].map((entry, index) => ({
        ...entry,
        side,
        y: heights[index],
      }));
    }),
    hiddenCount: climbers.length - shown.length,
  };
}

/**
 * Moves sorted heights apart as little as possible: groups that touch settle
 * around their common middle.
 */
function spread(wanted: number[], [from, to]: readonly [number, number]) {
  const groups: { sum: number; count: number }[] = [];
  wanted.forEach((height, index) => {
    groups.push({ sum: height - index * CHIP_GAP, count: 1 });
    while (
      groups.length > 1 &&
      groups.at(-2)!.sum / groups.at(-2)!.count >=
        groups.at(-1)!.sum / groups.at(-1)!.count
    ) {
      const last = groups.pop()!;
      groups.at(-1)!.sum += last.sum;
      groups.at(-1)!.count += last.count;
    }
  });
  const highest = to - (wanted.length - 1) * CHIP_GAP;
  return groups
    .flatMap(({ sum, count }) => Array<number>(count).fill(sum / count))
    .map(
      (start, index) =>
        Math.max(from, Math.min(highest, start)) + index * CHIP_GAP,
    );
}
