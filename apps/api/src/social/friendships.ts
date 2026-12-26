import type { Friendship } from "@ie307/contracts";
import { and, eq, or } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { friendships } from "../db/schema.js";

type FriendshipRow = typeof friendships.$inferSelect;

function toPair(userId: number, otherId: number) {
  return {
    userAId: Math.min(userId, otherId),
    userBId: Math.max(userId, otherId),
  };
}

function isPair(userId: number, otherId: number) {
  const { userAId, userBId } = toPair(userId, otherId);
  return and(
    eq(friendships.userAId, userAId),
    eq(friendships.userBId, userBId),
  );
}

function isPartOf(userId: number) {
  return or(eq(friendships.userAId, userId), eq(friendships.userBId, userId));
}

function getOtherId({ userAId, userBId }: FriendshipRow, userId: number) {
  return userAId === userId ? userBId : userAId;
}

/** A learner who was turned down is not told, their request seems to wait. */
function toFriendship(
  row: Pick<FriendshipRow, "status" | "requesterId"> | undefined,
  viewerId: number,
): Friendship {
  if (!row || row.status === "withdrawn") return "none";
  if (row.status === "accepted") return "friends";
  if (row.requesterId === viewerId) return "sent";
  return row.status === "pending" ? "received" : "none";
}

export async function getFriendship(
  db: Database,
  viewerId: number,
  otherId: number,
): Promise<Friendship> {
  const [row] = await db
    .select()
    .from(friendships)
    .where(isPair(viewerId, otherId));
  return toFriendship(row, viewerId);
}

export async function getFriendIds(
  db: Database,
  userId: number,
): Promise<number[]> {
  const rows = await db
    .select()
    .from(friendships)
    .where(and(isPartOf(userId), eq(friendships.status, "accepted")));
  return rows.map((row) => getOtherId(row, userId));
}

/** Everyone who is a friend, or would be one with an answer, newest first. */
export async function getFriendLists(db: Database, userId: number) {
  const rows = await db.select().from(friendships).where(isPartOf(userId));
  const idsOf = (wanted: Friendship) =>
    rows
      .filter((row) => toFriendship(row, userId) === wanted)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((row) => getOtherId(row, userId));
  return {
    friendIds: idsOf("friends"),
    requesterIds: idsOf("received"),
    sentIds: idsOf("sent"),
  };
}

/**
 * Asks someone, or says yes to someone who already asked. Returns what the
 * other learner should hear about: nothing when it changes nothing for them.
 */
export async function requestFriend(
  db: Database,
  userId: number,
  otherId: number,
): Promise<"received" | "friends" | null> {
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(friendships)
      .values({ ...toPair(userId, otherId), requesterId: userId })
      .onConflictDoNothing()
      .returning();
    if (created) return "received";

    const [row] = await tx
      .select()
      .from(friendships)
      .where(isPair(userId, otherId))
      .for("update");
    if (!row || row.status === "accepted") return null;

    if (row.requesterId === userId) {
      if (row.status === "withdrawn") {
        await tx
          .update(friendships)
          .set({ status: "declined" })
          .where(isPair(userId, otherId));
      }
      return null;
    }
    // Both want it, even if this learner said no before.
    const isAsking = row.status !== "withdrawn";
    await tx
      .update(friendships)
      .set(
        isAsking
          ? { status: "accepted" }
          : { status: "pending", requesterId: userId, createdAt: new Date() },
      )
      .where(isPair(userId, otherId));
    return isAsking ? "friends" : "received";
  });
}

/**
 * Ends a friendship, takes a request back, or turns one down. Returns whether
 * the other learner sees a difference.
 */
export async function removeFriend(
  db: Database,
  userId: number,
  otherId: number,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(friendships)
      .where(isPair(userId, otherId))
      .for("update");
    const friendship = toFriendship(row, userId);
    if (!row || friendship === "none") return false;

    if (friendship === "received" || row.status === "declined") {
      await tx
        .update(friendships)
        .set({ status: friendship === "received" ? "declined" : "withdrawn" })
        .where(isPair(userId, otherId));
      return false;
    }
    await tx.delete(friendships).where(isPair(userId, otherId));
    return true;
  });
}
