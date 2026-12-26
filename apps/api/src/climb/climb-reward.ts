import { getFloorsForCard, type NameCard } from "@ie307/contracts";
import { and, eq, inArray, isNotNull } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { climbFloors } from "../db/schema.js";

/** Whether the learner has won everything that the card is made of. */
export async function canUseCard(
  db: Pick<NodePgDatabase, "$count">,
  userId: number,
  card: NameCard,
): Promise<boolean> {
  const floors = getFloorsForCard(card);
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
