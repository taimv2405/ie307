import { addToStreak, type ChatStreak, getDayKey } from "@ie307/contracts";
import { eq } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { chatRooms } from "../db/schema.js";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type StreakRow = Pick<
  typeof chatRooms.$inferSelect,
  "userAId" | "streakDays" | "streakOn" | "userAWroteOn" | "userBWroteOn"
>;

/** The streak as one of the two learners sees it. */
export function toChatStreak(room: StreakRow, viewerId: number): ChatStreak {
  const isA = room.userAId === viewerId;
  return {
    days: room.streakDays,
    lastDay: room.streakOn,
    myDay: isA ? room.userAWroteOn : room.userBWroteOn,
    partnerDay: isA ? room.userBWroteOn : room.userAWroteOn,
  };
}

/** Moves the chat to the top of both lists and counts the day. */
export async function recordWriting(
  tx: Transaction,
  roomId: string,
  writerId: number,
  now: Date,
) {
  // Both can write at the same moment, and neither may undo the other's day.
  const [room] = await tx
    .select()
    .from(chatRooms)
    .where(eq(chatRooms.id, roomId))
    .for("update");
  if (!room) return;

  const isA = room.userAId === writerId;
  const { days, lastDay, myDay, partnerDay } = addToStreak(
    toChatStreak(room, writerId),
    "me",
    getDayKey(now),
  );
  await tx
    .update(chatRooms)
    .set({
      updatedAt: now,
      streakDays: days,
      streakOn: lastDay,
      userAWroteOn: isA ? myDay : partnerDay,
      userBWroteOn: isA ? partnerDay : myDay,
    })
    .where(eq(chatRooms.id, roomId));
}
