import type { FeedbackRequest, ReportReason } from "@ie307/contracts";
import {
  bigint,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth.schema.js";
import { chatRooms } from "./social.schema.js";

/** Neither of the two sees the other while there is a row for them. */
export const userBlocks = pgTable(
  "user_blocks",
  {
    blockerId: bigint("blocker_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blockedId: bigint("blocked_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.blockerId, t.blockedId] }),
    index("user_block_blocked_idx").on(t.blockedId),
  ],
);

export const userReports = pgTable(
  "user_reports",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    /** Stays without a name when the one who reported leaves. */
    reporterId: bigint("reporter_id", { mode: "number" }).references(
      () => users.id,
      { onDelete: "set null" },
    ),
    reportedId: bigint("reported_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").$type<ReportReason>().notNull(),
    note: text("note"),
    roomId: uuid("room_id").references(() => chatRooms.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("user_report_reported_idx").on(t.reportedId, t.createdAt)],
);

export const feedback = pgTable("feedback", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  userId: bigint("user_id", { mode: "number" }).references(() => users.id, {
    onDelete: "set null",
  }),
  kind: text("kind").$type<FeedbackRequest["kind"]>().notNull(),
  text: text("text").notNull(),
  appVersion: text("app_version").notNull(),
  platform: text("platform").$type<FeedbackRequest["platform"]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
