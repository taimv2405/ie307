import type { ClimbFloor, ClimbSource, WishColor } from "@ie307/contracts";
import {
  bigint,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { users } from "./auth.schema.js";

const userId = () =>
  bigint("user_id", { mode: "number" })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

const partnerId = () =>
  bigint("partner_id", { mode: "number" }).references(() => users.id, {
    onDelete: "set null",
  });

const time = (name: string) => timestamp(name, { withTimezone: true });

/** The floor each learner gets points on at the moment. */
export const climbers = pgTable("climbers", {
  userId: userId().primaryKey(),
  floor: text("floor").$type<ClimbFloor>().notNull(),
});

export const climbFloors = pgTable(
  "climb_floors",
  {
    userId: userId(),
    floor: text("floor").$type<ClimbFloor>().notNull(),
    points: integer("points").notNull().default(0),
    /** What was done before this does not light the lanterns here. */
    enteredAt: time("entered_at").notNull(),
    clearedAt: time("cleared_at"),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.floor] }),
    index("climb_floor_points_idx").on(t.floor, t.points),
  ],
);

/** Everything that was counted, so that nothing is counted twice. */
export const climbPoints = pgTable(
  "climb_points",
  {
    userId: userId(),
    /** Names the game, the paper of the week or the learner it is about. */
    key: text("key").notNull(),
    source: text("source").$type<ClimbSource | "left">().notNull(),
    partnerId: partnerId(),
    /** 0 for what is over a daily limit. */
    points: integer("points").notNull(),
    earnedAt: time("earned_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.key] }),
    index("climb_point_earned_idx").on(t.earnedAt),
  ],
);

/** The bridge over the river: spans are days on which someone did something. */
export const climbBridges = pgTable("climb_bridges", {
  userId: userId().primaryKey(),
  startedAt: time("started_at").notNull(),
  partnerId: partnerId(),
  /** Another partner starts from their own side again. */
  partnerSince: time("partner_since").notNull(),
});

export const climbWishes = pgTable("climb_wishes", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  userId: userId().unique(),
  text: text("text").notNull(),
  color: text("color").$type<WishColor>().notNull(),
  createdAt: time("created_at").notNull().defaultNow(),
});

export const climbWishReports = pgTable(
  "climb_wish_reports",
  {
    wishId: bigint("wish_id", { mode: "number" })
      .notNull()
      .references(() => climbWishes.id, { onDelete: "cascade" }),
    userId: userId(),
  },
  (t) => [primaryKey({ columns: [t.wishId, t.userId] })],
);
