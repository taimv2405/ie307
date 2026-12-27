import {
  type CityId,
  type CityStamp,
  cityIdSchema,
  MAX_CARD_STAMPS,
  type ShownStamps,
} from "@ie307/contracts";
import { and, desc, eq, gte, inArray, min, or } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { chatMessages, chatRooms, cityStamps, users } from "../db/schema.js";
import { isVisibleTo } from "./blocks.js";
import { SHOWN_CITY } from "./shown-city.js";

/** Where someone says they are. Simulated learners are not in the database. */
type GetCity = (partnerId: number, storedCity: string | null) => CityId | null;

type Options = {
  getCity: GetCity;
  /** Only looks at the chat that just got a message. */
  only?: { roomId: string; partnerId: number };
};

/**
 * When each learner answered `userId` for the first time, or the reverse, in
 * all their chats or in one, ever or since a moment.
 */
export async function getFirstTalks(
  db: Database,
  userId: number,
  { roomId, since }: { roomId?: string; since?: Date } = {},
) {
  const myRooms = db
    .select({ id: chatRooms.id })
    .from(chatRooms)
    .where(or(eq(chatRooms.userAId, userId), eq(chatRooms.userBId, userId)));
  const rows = await db
    .select({
      roomId: chatMessages.roomId,
      senderId: chatMessages.senderId,
      firstAt: min(chatMessages.createdAt),
    })
    .from(chatMessages)
    .where(
      and(
        roomId
          ? eq(chatMessages.roomId, roomId)
          : inArray(chatMessages.roomId, myRooms),
        since && gte(chatMessages.createdAt, since),
      ),
    )
    .groupBy(chatMessages.roomId, chatMessages.senderId);

  const mine = new Map(
    rows.flatMap((row) =>
      row.senderId === userId && row.firstAt ? [[row.roomId, row.firstAt]] : [],
    ),
  );
  const talks = new Map<number, Date>();
  for (const { roomId, senderId, firstAt } of rows) {
    const myFirstAt = mine.get(roomId);
    if (senderId === userId || !firstAt || !myFirstAt) continue;
    const talkedAt = firstAt > myFirstAt ? firstAt : myFirstAt;
    const known = talks.get(senderId);
    if (!known || talkedAt < known) talks.set(senderId, talkedAt);
  }
  return talks;
}

/** Adds the stamps `userId` has earned but not got yet, and returns those. */
export async function collectStamps(
  db: Database,
  userId: number,
  { getCity, only }: Options,
): Promise<CityStamp[]> {
  const owned = await db
    .select({ city: cityStamps.city, partnerId: cityStamps.partnerId })
    .from(cityStamps)
    .where(eq(cityStamps.userId, userId));
  const cities = new Set(owned.map((stamp) => stamp.city));
  const givers = new Set(owned.map((stamp) => stamp.partnerId));
  if (only && givers.has(only.partnerId)) return [];

  const talks = await getFirstTalks(db, userId, only);
  const partnerIds = [...talks.keys()].filter((id) => !givers.has(id));
  if (partnerIds.length === 0) return [];

  const partners = await db
    .select({ id: users.id, name: users.name, city: SHOWN_CITY })
    .from(users)
    .where(inArray(users.id, partnerIds));

  const earned = partners
    .flatMap(({ id, name, city: storedCity }) => {
      const city = getCity(id, storedCity);
      const stampedAt = talks.get(id);
      return city && stampedAt ? [{ id, name, city, stampedAt }] : [];
    })
    .sort((a, b) => a.stampedAt.getTime() - b.stampedAt.getTime())
    .filter(({ city }) => {
      const isNew = !cities.has(city);
      cities.add(city);
      return isNew;
    });
  if (earned.length === 0) return [];

  // Both sides may write at the same moment.
  const added = await db
    .insert(cityStamps)
    .values(
      earned.map(({ id, city, stampedAt }) => ({
        userId,
        city,
        partnerId: id,
        stampedAt,
      })),
    )
    .onConflictDoNothing()
    .returning({ city: cityStamps.city });

  const addedCities = new Set(added.map((stamp) => stamp.city));
  return earned
    .filter(({ city }) => addedCities.has(city))
    .map(({ id, name, city, stampedAt }) => ({
      city,
      stampedAt: stampedAt.toISOString(),
      partner: { id, name },
    }));
}

/**
 * Newest first, without cities that are no longer on the map. A stamp stays
 * when its giver hides where they live, but no longer says who it was.
 */
export async function getStampBook(
  db: Database,
  userId: number,
): Promise<CityStamp[]> {
  const rows = await db
    .select({
      city: cityStamps.city,
      stampedAt: cityStamps.stampedAt,
      partnerId: users.id,
      partnerName: users.name,
    })
    .from(cityStamps)
    .leftJoin(
      users,
      and(
        eq(users.id, cityStamps.partnerId),
        eq(users.hideCity, false),
        isVisibleTo(db, userId, users.id),
      ),
    )
    .where(eq(cityStamps.userId, userId))
    .orderBy(desc(cityStamps.stampedAt));

  return rows.flatMap(({ city, stampedAt, partnerId, partnerName }) =>
    cityIdSchema.safeParse(city).success
      ? [
          {
            city,
            stampedAt: stampedAt.toISOString(),
            partner:
              partnerId !== null && partnerName !== null
                ? { id: partnerId, name: partnerName }
                : null,
          },
        ]
      : [],
  );
}

/** The stamps picked for the card, or else the newest ones. */
export function pickShownStamps(
  book: readonly Pick<CityStamp, "city" | "stampedAt">[],
  picked: readonly CityId[] = [],
): ShownStamps {
  const chosen = picked.flatMap(
    (city) => book.find((stamp) => stamp.city === city) ?? [],
  );
  const shown = chosen.length > 0 ? chosen : book.slice(0, MAX_CARD_STAMPS);
  return {
    count: book.length,
    shown: shown.map(({ city, stampedAt }) => ({ city, stampedAt })),
  };
}
