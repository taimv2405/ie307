import type { HangWishRequest, WishColor } from "@ie307/contracts";
import { and, count, desc, eq, gte, ne, notExists } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { climbWishes, climbWishReports } from "../db/schema.js";
import { isVisibleTo } from "../social/blocks.js";

const MAX_WISHES = 12;
/** After this many reports nobody else sees a wish. */
const REPORTS_TO_HIDE = 3;

export type Wish = {
  id: number;
  userId: number;
  text: string;
  color: WishColor;
};

const COLUMNS = {
  id: climbWishes.id,
  userId: climbWishes.userId,
  text: climbWishes.text,
  color: climbWishes.color,
};

export async function getWishes(
  db: Database,
  userId: number,
): Promise<{ mine: Wish | null; others: Wish[] }> {
  const reports = db
    .select({ wishId: climbWishReports.wishId })
    .from(climbWishReports)
    .where(eq(climbWishReports.wishId, climbWishes.id));
  const [[mine], others] = await Promise.all([
    db.select(COLUMNS).from(climbWishes).where(eq(climbWishes.userId, userId)),
    db
      .select(COLUMNS)
      .from(climbWishes)
      .where(
        and(
          ne(climbWishes.userId, userId),
          isVisibleTo(db, userId, climbWishes.userId),
          notExists(
            db
              .select({ wishId: climbWishReports.wishId })
              .from(climbWishReports)
              .where(
                and(
                  eq(climbWishReports.wishId, climbWishes.id),
                  eq(climbWishReports.userId, userId),
                ),
              ),
          ),
          notExists(
            reports
              .groupBy(climbWishReports.wishId)
              .having(gte(count(), REPORTS_TO_HIDE)),
          ),
        ),
      )
      .orderBy(desc(climbWishes.createdAt), desc(climbWishes.id))
      .limit(MAX_WISHES),
  ]);
  return { mine: mine ?? null, others };
}

/** Everyone has one wish; another one takes its place. */
export async function hangWish(
  db: Database,
  userId: number,
  { text, color }: HangWishRequest,
) {
  await db.transaction(async (tx) => {
    await tx.delete(climbWishes).where(eq(climbWishes.userId, userId));
    await tx.insert(climbWishes).values({ userId, text, color });
  });
}

export async function takeWishDown(db: Database, userId: number) {
  await db.delete(climbWishes).where(eq(climbWishes.userId, userId));
}

export async function reportWish(
  db: Database,
  userId: number,
  wishId: number,
): Promise<boolean> {
  const [wish] = await db
    .select({ id: climbWishes.id })
    .from(climbWishes)
    .where(and(eq(climbWishes.id, wishId), ne(climbWishes.userId, userId)));
  if (!wish) return false;
  await db
    .insert(climbWishReports)
    .values({ wishId, userId })
    .onConflictDoNothing();
  return true;
}
