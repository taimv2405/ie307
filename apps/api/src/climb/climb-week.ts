import {
  type ClimbFloor,
  type ClimbSpot,
  getFloorBefore,
  isHiddenFloor,
} from "@ie307/contracts";
import {
  and,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  lt,
  max,
  or,
  sql,
  sum,
} from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { climbers, climbFloors, climbPoints } from "../db/schema.js";
import { addDays, getWeekStart } from "./climb-calendar.js";

export type WeekPlace = { userId: number; rank: number; points: number };

/**
 * Everyone with points in the week that starts then, the most first. Whoever
 * got there earlier is ahead of someone with as many.
 */
export async function getWeekPlaces(
  db: Database,
  weekStart: Date,
  among?: readonly number[],
): Promise<WeekPlace[]> {
  const points = sql<number>`sum(${climbPoints.points})`.mapWith(Number);
  const rows = await db
    .select({ userId: climbPoints.userId, points })
    .from(climbPoints)
    .where(
      and(
        gte(climbPoints.earnedAt, weekStart),
        lt(climbPoints.earnedAt, addDays(weekStart, 7)),
        sql`${climbPoints.points} > 0`,
        among && inArray(climbPoints.userId, [...among]),
      ),
    )
    .groupBy(climbPoints.userId)
    .orderBy(desc(points), max(climbPoints.earnedAt), climbPoints.userId);
  return rows.map((row, index) => ({ ...row, rank: index + 1 }));
}

/** The floor each of them is on; learners who never started are left out. */
export async function getSpots(
  db: Database,
  userIds: readonly number[],
): Promise<Map<number, ClimbSpot>> {
  if (userIds.length === 0) return new Map();
  const rows = await db
    .select({
      userId: climbers.userId,
      floor: climbFloors.floor,
      points: climbFloors.points,
    })
    .from(climbers)
    .innerJoin(
      climbFloors,
      and(
        eq(climbFloors.userId, climbers.userId),
        eq(climbFloors.floor, climbers.floor),
      ),
    )
    .where(inArray(climbers.userId, [...userIds]));
  return new Map(
    rows.map(({ userId, floor, points }) => [userId, { floor, points }]),
  );
}

/** Which of them may hear of this floor: everyone, unless it is hidden. */
export async function getWhoKnows(
  db: Database,
  userIds: readonly number[],
  floor: ClimbFloor,
): Promise<Set<number>> {
  if (!isHiddenFloor(floor)) return new Set(userIds);
  const rows = await db
    .select({ userId: climbFloors.userId })
    .from(climbFloors)
    .where(
      and(
        inArray(climbFloors.userId, [...userIds]),
        or(
          eq(climbFloors.floor, floor),
          and(
            eq(climbFloors.floor, getFloorBefore(floor)!),
            isNotNull(climbFloors.clearedAt),
          ),
        ),
      ),
    );
  return new Set(rows.map(({ userId }) => userId));
}

export async function getTotal(db: Database, userId: number): Promise<number> {
  const [row] = await db
    .select({ total: sum(climbPoints.points).mapWith(Number) })
    .from(climbPoints)
    .where(eq(climbPoints.userId, userId));
  return row?.total ?? 0;
}

/** What a profile tells about someone's climb. */
export async function getStanding(db: Database, userId: number) {
  const [places, spots, total] = await Promise.all([
    getWeekPlaces(db, getWeekStart(new Date())),
    getSpots(db, [userId]),
    getTotal(db, userId),
  ]);
  return {
    rank: places.find((place) => place.userId === userId)?.rank ?? null,
    spot: spots.get(userId) ?? null,
    total,
  };
}
