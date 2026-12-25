import { sql } from "drizzle-orm";
import {
  bigint,
  bytea,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { MaryMatch } from "../../mary/mary-match.js";
import { users } from "./auth.schema.js";
import { chatRooms } from "./social.schema.js";

export const maryGames = pgTable(
  "mary_games",
  {
    id: uuid("id").primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => chatRooms.id, { onDelete: "cascade" }),
    playerAId: bigint("player_a_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    playerBId: bigint("player_b_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    invitedById: bigint("invited_by_id", { mode: "number" }).notNull(),
    status: text("status").$type<MaryMatch["status"]>().notNull(),
    revision: integer("revision").notNull(),
    match: jsonb("match").$type<MaryMatch>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("mary_game_room_idx").on(t.roomId, t.createdAt),
    uniqueIndex("mary_game_open_room_idx")
      .on(t.roomId)
      .where(sql`${t.status} in ('invited', 'playing')`),
    index("mary_game_player_a_idx").on(t.playerAId),
    index("mary_game_player_b_idx").on(t.playerBId),
  ],
);

export const maryRecordings = pgTable(
  "mary_recordings",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => maryGames.id, { onDelete: "cascade" }),
    round: integer("round").notNull(),
    receiverId: bigint("receiver_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mimeType: text("mime_type").notNull(),
    audio: bytea("audio").notNull(),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.round, t.receiverId] })],
);
