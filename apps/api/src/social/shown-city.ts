import { type CityId, cityIdSchema } from "@ie307/contracts";
import { sql } from "drizzle-orm";
import { users } from "../db/schema.js";

/** Where others see that someone lives: nowhere when they hide it. */
export const SHOWN_CITY = sql<
  string | null
>`case when ${users.hideCity} then null else ${users.city} end`;

export function toCityId(raw: string | null): CityId | null {
  return cityIdSchema.safeParse(raw).data ?? null;
}
