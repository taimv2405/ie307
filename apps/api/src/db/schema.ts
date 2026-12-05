import {
  bigint,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const readings = pgTable("readings", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  userId: bigint("user_id", { mode: "number" })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sentences = pgTable(
  "sentences",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    readingId: bigint("reading_id", { mode: "number" })
      .notNull()
      .references(() => readings.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull(),
    text: text("text").notNull(),
    translation: text("translation"),
    audioUrl: text("audio_url"),
  },
  (t) => [unique().on(t.readingId, t.sortOrder)],
);
