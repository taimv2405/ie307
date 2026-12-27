import type {
  ChatImage,
  ChatMessageKind,
  CityId,
  GameKind,
  NotificationKind,
  VoiceClip,
} from "@ie307/contracts";
import { sql } from "drizzle-orm";
import {
  bigint,
  bytea,
  date,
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
import { users } from "./auth.schema.js";
import { jlptLevelEnum } from "./exam.schema.js";

/** The 1-on-1 chat of two learners. Meeting again goes on in the same one. */
export const chatRooms = pgTable(
  "chat_rooms",
  {
    id: uuid("id").primaryKey(),
    userAId: bigint("user_a_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userBId: bigint("user_b_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    level: jlptLevelEnum("level").notNull().default("N5"),
    topicPromptJp: text("topic_prompt_jp").notNull(),
    topicPromptVi: text("topic_prompt_vi").notNull(),
    topicPromptEn: text("topic_prompt_en").notNull(),
    status: text("status").notNull().default("active"),
    userALastReadId: bigint("user_a_last_read_id", { mode: "number" }),
    userBLastReadId: bigint("user_b_last_read_id", { mode: "number" }),
    /** Days in a row on which both wrote, up to and including streakOn. */
    streakDays: integer("streak_days").notNull().default(0),
    streakOn: date("streak_on", { mode: "string" }),
    userAWroteOn: date("user_a_wrote_on", { mode: "string" }),
    userBWroteOn: date("user_b_wrote_on", { mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("chat_room_user_a_idx").on(t.userAId, t.updatedAt),
    index("chat_room_user_b_idx").on(t.userBId, t.updatedAt),
    uniqueIndex("chat_room_pair_idx").on(
      sql`least(${t.userAId}, ${t.userBId})`,
      sql`greatest(${t.userAId}, ${t.userBId})`,
    ),
  ],
);

/** Messages exchanged inside a 1-on-1 chat room, with optional Japanese correction. */
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => chatRooms.id, { onDelete: "cascade" }),
    senderId: bigint("sender_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").$type<ChatMessageKind>().notNull().default("text"),
    content: text("content").notNull(),
    mediaId: text("media_id"),
    voice: jsonb("voice").$type<VoiceClip>(),
    image: jsonb("image").$type<ChatImage>(),
    correction: text("correction"),
    replyToMessageId: bigint("reply_to_message_id", { mode: "number" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("chat_message_room_idx").on(t.roomId, t.id)],
);

/** The sound of a voice message, apart so that reading a chat stays quick. */
export const chatVoiceAudio = pgTable("chat_voice_audio", {
  messageId: bigint("message_id", { mode: "number" })
    .primaryKey()
    .references(() => chatMessages.id, { onDelete: "cascade" }),
  mimeType: text("mime_type").notNull(),
  audio: bytea("audio").notNull(),
});

/** The picture of a photo message, apart for the same reason. */
export const chatPhotos = pgTable("chat_photos", {
  messageId: bigint("message_id", { mode: "number" })
    .primaryKey()
    .references(() => chatMessages.id, { onDelete: "cascade" }),
  /** Always WebP. */
  picture: bytea("picture").notNull(),
});

/** One emoji per learner and message, like in most chat apps. */
export const chatMessageReactions = pgTable(
  "chat_message_reactions",
  {
    messageId: bigint("message_id", { mode: "number" })
      .notNull()
      .references(() => chatMessages.id, { onDelete: "cascade" }),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    emoji: text("emoji").notNull(),
  },
  (t) => [primaryKey({ columns: [t.messageId, t.userId] })],
);

/** Who likes whose profile, at most once each. */
export const profileLikes = pgTable(
  "profile_likes",
  {
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    likedById: bigint("liked_by_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.likedById] })],
);

/**
 * One row for each two learners who are friends, or where one asked. The
 * smaller id comes first, so nobody can be in the table twice.
 */
export const friendships = pgTable(
  "friendships",
  {
    userAId: bigint("user_a_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userBId: bigint("user_b_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    requesterId: bigint("requester_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /**
     * After "declined", the one who asked still sees a request that waits.
     * Taking it back makes it "withdrawn", so asking again stays silent.
     */
    status: text("status")
      .$type<"pending" | "accepted" | "declined" | "withdrawn">()
      .notNull()
      .default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userAId, t.userBId] }),
    index("friendship_user_b_idx").on(t.userBId),
  ],
);

/**
 * One stamp for each city, from the first learner there who chatted back.
 * Nobody gives a second one, so moving house again and again earns nothing.
 */
export const cityStamps = pgTable(
  "city_stamps",
  {
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    city: text("city").$type<CityId>().notNull(),
    partnerId: bigint("partner_id", { mode: "number" }).references(
      () => users.id,
      { onDelete: "set null" },
    ),
    stampedAt: timestamp("stamped_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.city] }),
    uniqueIndex("city_stamp_partner_idx").on(t.userId, t.partnerId),
  ],
);

/** Phones that want to hear about new messages while the app is closed. */
export const pushTokens = pgTable(
  "push_tokens",
  {
    token: text("token").primaryKey(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    language: text("language").$type<"en" | "vi">().notNull(),
    muted: jsonb("muted").$type<NotificationKind[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("push_token_user_idx").on(t.userId)],
);

export const gameResults = pgTable(
  "game_results",
  {
    id: uuid("id").primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => chatRooms.id, { onDelete: "cascade" }),
    kind: text("kind").$type<GameKind>().notNull(),
    playerAId: bigint("player_a_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    playerBId: bigint("player_b_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Empty for a draw. */
    winnerId: bigint("winner_id", { mode: "number" }),
    endReason: text("end_reason").$type<"won" | "draw" | "left">().notNull(),
    playerAScore: integer("player_a_score").notNull(),
    playerBScore: integer("player_b_score").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("game_result_player_a_idx").on(t.playerAId),
    index("game_result_player_b_idx").on(t.playerBId),
  ],
);
