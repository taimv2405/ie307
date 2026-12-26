import { and, desc, eq, notExists, or, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { Database } from "../db/relations.js";
import {
  chatRooms,
  climbBridges,
  friendships,
  userBlocks,
  users,
} from "../db/schema.js";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Db = Database | Transaction;

/** Rows where one of the two columns is each learner. */
export function isBetween(
  columnA: AnyPgColumn,
  columnB: AnyPgColumn,
  userId: number,
  otherId: number | AnyPgColumn,
) {
  return or(
    and(eq(columnA, userId), eq(columnB, otherId)),
    and(eq(columnA, otherId), eq(columnB, userId)),
  );
}

/**
 * Leaves out everyone who blocked the learner or was blocked by them: whoever
 * blocks someone does not see them any more either.
 */
export function isVisibleTo(db: Db, userId: number, otherId: AnyPgColumn) {
  return notExists(
    db
      .select({ one: sql`1` })
      .from(userBlocks)
      .where(
        isBetween(userBlocks.blockerId, userBlocks.blockedId, userId, otherId),
      ),
  );
}

export async function isBlockedBetween(
  db: Db,
  userId: number,
  otherId: number,
): Promise<boolean> {
  const rows = await db.$count(
    userBlocks,
    isBetween(userBlocks.blockerId, userBlocks.blockedId, userId, otherId),
  );
  return rows > 0;
}

/** Everyone on either side of a block with the learner. */
export async function getHiddenIds(
  db: Db,
  userId: number,
): Promise<Set<number>> {
  const rows = await db
    .select()
    .from(userBlocks)
    .where(
      or(eq(userBlocks.blockerId, userId), eq(userBlocks.blockedId, userId)),
    );
  return new Set(
    rows.map(({ blockerId, blockedId }) =>
      blockerId === userId ? blockedId : blockerId,
    ),
  );
}

export async function getBlockedLearners(db: Db, userId: number) {
  return db
    .select({
      id: users.id,
      name: users.name,
      avatarUrl: users.avatarUrl,
      look: users.look,
      blockedAt: userBlocks.createdAt,
    })
    .from(userBlocks)
    .innerJoin(users, eq(users.id, userBlocks.blockedId))
    .where(eq(userBlocks.blockerId, userId))
    .orderBy(desc(userBlocks.createdAt), desc(users.id));
}

/** Also ends whatever the two still shared, which an unblock does not undo. */
export async function blockLearner(db: Database, userId: number, id: number) {
  return db.transaction(async (tx) => {
    await tx
      .insert(userBlocks)
      .values({ blockerId: userId, blockedId: id })
      .onConflictDoNothing();
    const friendship = await tx
      .delete(friendships)
      .where(isBetween(friendships.userAId, friendships.userBId, userId, id))
      .returning({ userAId: friendships.userAId });
    await tx
      .update(climbBridges)
      .set({ partnerId: null })
      .where(
        isBetween(climbBridges.userId, climbBridges.partnerId, userId, id),
      );
    const closedRooms = await tx
      .update(chatRooms)
      .set({ status: "closed" })
      .where(
        and(
          eq(chatRooms.status, "active"),
          isBetween(chatRooms.userAId, chatRooms.userBId, userId, id),
        ),
      )
      .returning();
    return { closedRooms, hadFriendship: friendship.length > 0 };
  });
}

export async function unblockLearner(db: Db, userId: number, id: number) {
  await db
    .delete(userBlocks)
    .where(and(eq(userBlocks.blockerId, userId), eq(userBlocks.blockedId, id)));
}
