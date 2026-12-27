import { getFloorsForLook, type ProfileLook } from "@ie307/contracts";
import { and, eq, inArray, isNotNull } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { climbFloors } from "../db/schema.js";

/** Whether the learner has won everything that they want to be seen with. */
export async function canUseLook(
  db: Pick<NodePgDatabase, "$count">,
  userId: number,
  look: Partial<ProfileLook>,
): Promise<boolean> {
  const floors = getFloorsForLook(look);
  if (floors.length === 0) return true;
  const cleared = await db.$count(
    climbFloors,
    and(
      eq(climbFloors.userId, userId),
      inArray(climbFloors.floor, floors),
      isNotNull(climbFloors.clearedAt),
    ),
  );
  return cleared === floors.length;
}
