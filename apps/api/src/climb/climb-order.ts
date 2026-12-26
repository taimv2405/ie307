import {
  CLIMB_ROUTES,
  CLIMB_RULES,
  type ClimbFloor,
  type ClimbSpot,
} from "@ie307/contracts";

const ROUTES: readonly (readonly ClimbFloor[])[] = Object.values(CLIMB_ROUTES);

/** Floors behind them, plus how much of the current one. */
function getProgress(
  { floor, points }: ClimbSpot,
  route: readonly ClimbFloor[],
): number {
  const part = Math.min(1, points / CLIMB_RULES[floor].points);
  // The next floor is further on than the top of this one.
  return route.indexOf(floor) + part * 0.999;
}

/**
 * Whether someone who went from `before` to `after` passed `other` on the way.
 * One in the sky and one in the sea cannot pass each other.
 */
export function hasPassed(
  before: ClimbSpot,
  after: ClimbSpot,
  other: ClimbSpot,
): boolean {
  const route = ROUTES.find((floors) =>
    [before, after, other].every(({ floor }) => floors.includes(floor)),
  );
  if (!route) return false;
  const otherProgress = getProgress(other, route);
  return (
    getProgress(before, route) <= otherProgress &&
    getProgress(after, route) > otherProgress
  );
}

/** Every point it takes to get there from the foot of Mt. Fuji. */
export function getPointsUpTo({ floor, points }: ClimbSpot): number {
  const route = ROUTES.find((floors) => floors.includes(floor))!;
  return route
    .slice(0, route.indexOf(floor))
    .reduce((sum, below) => sum + CLIMB_RULES[below].points, points);
}
