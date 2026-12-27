import {
  bigint,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { users } from "./auth.schema.js";

export const karutaRecords = pgTable(
  "karuta_records",
  {
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    pairId: text("pair_id").notNull(),
    reads: integer("reads").notNull().default(0),
    takes: integer("takes").notNull().default(0),
    bestMs: integer("best_ms"),
    lastReadAt: timestamp("last_read_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.pairId] })],
);
