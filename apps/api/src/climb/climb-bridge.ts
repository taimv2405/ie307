import { BRIDGE_SPANS } from "@ie307/contracts";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { climbBridges, climbPoints } from "../db/schema.js";
import { getDayKey, getDayStart } from "./climb-calendar.js";
import type { Transaction } from "./climb-ledger.js";

type Db = Database | Transaction;

/** On how many days they won points with a game or an exam. */
async function countActiveDays(
  db: Db,
  userId: number,
  since: Date,
): Promise<number> {
  const rows = await db
    .select({ earnedAt: climbPoints.earnedAt })
    .from(climbPoints)
    .where(
      and(
        eq(climbPoints.userId, userId),
        inArray(climbPoints.source, ["win", "draw", "loss", "exam"]),
        sql`${climbPoints.points} > 0`,
        gte(climbPoints.earnedAt, getDayStart(since)),
      ),
    );
  return new Set(rows.map(({ earnedAt }) => getDayKey(earnedAt))).size;
}

export async function getBridge(
  db: Db,
  userId: number,
  isVirtual: (userId: number) => boolean,
) {
  const [row] = await db
    .select()
    .from(climbBridges)
    .where(eq(climbBridges.userId, userId));
  if (!row) return null;

  const { partnerId, partnerSince, startedAt } = row;
  const mine = Math.min(
    BRIDGE_SPANS,
    await countActiveDays(db, userId, startedAt),
  );
  const today = getDayStart(new Date()).getTime();
  const theirs =
    partnerId === null
      ? 0
      : isVirtual(partnerId)
        ? // Simulated learners build something every day.
          (today - getDayStart(partnerSince).getTime()) / 86_400_000 + 1
        : await countActiveDays(db, partnerId, partnerSince);
  return { partnerId, mine, theirs: Math.min(BRIDGE_SPANS - mine, theirs) };
}

export async function countSpans(
  db: Db,
  userId: number,
  isVirtual: (userId: number) => boolean,
): Promise<number> {
  const bridge = await getBridge(db, userId, isVirtual);
  return bridge ? bridge.mine + bridge.theirs : 0;
}

/** Own spans stay when the learner goes on with someone else. */
export async function pickBridgePartner(
  db: Db,
  userId: number,
  partnerId: number,
) {
  const now = new Date();
  await db
    .insert(climbBridges)
    .values({ userId, partnerId, startedAt: now, partnerSince: now })
    .onConflictDoUpdate({
      target: climbBridges.userId,
      set: { partnerId, partnerSince: now },
    });
}
