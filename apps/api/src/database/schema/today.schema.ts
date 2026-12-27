import type { TextSpan } from "@ie307/contracts";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth.schema.js";

export const learningLanguageEnum = pgEnum("learning_language", ["en", "ja"]);
export const reviewRatingEnum = pgEnum("review_rating", [
  "forgot",
  "hard",
  "good",
]);

const id = () =>
  bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity();

const userId = () =>
  bigint("user_id", { mode: "number" })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

const phraseId = () =>
  text("phrase_id")
    .notNull()
    // Checked after the cascades, so a learner's own phrases can go with them.
    .references(() => activityPhrases.id, { onDelete: "no action" });

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** What a learner typed, when no ready-made activity fits it. */
export const customActivities = pgTable(
  "custom_activities",
  {
    id: uuid("id").primaryKey(),
    userId: userId(),
    language: learningLanguageEnum("language").notNull(),
    title: text("title").notNull(),
    emoji: text("emoji").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("custom_activity_user_idx").on(t.userId, t.language)],
);

export const activityPhrases = pgTable(
  "activity_phrases",
  {
    id: text("id").primaryKey(),
    language: learningLanguageEnum("language").notNull(),
    activityId: text("activity_id"),
    /** Null for the ready-made phrases, which everyone gets. */
    customActivityId: uuid("custom_activity_id").references(
      () => customActivities.id,
      { onDelete: "cascade" },
    ),
    userId: bigint("user_id", { mode: "number" }).references(() => users.id, {
      onDelete: "cascade",
    }),
    readingTitle: text("reading_title"),
    isFromChat: boolean("is_from_chat").notNull().default(false),
    text: text("text").notNull(),
    pronunciation: text("pronunciation"),
    meaning: text("meaning").notNull(),
    usage: text("usage"),
    grammarPattern: text("grammar_pattern"),
    exampleText: text("example_text").notNull(),
    /** Null for a message, which nobody has translated. */
    exampleTranslation: text("example_translation"),
    exampleSpans: jsonb("example_spans").$type<TextSpan[]>().notNull(),
    sortOrder: integer("sort_order").notNull(),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [
    index("activity_phrase_language_idx").on(t.language, t.activityId),
    index("activity_phrase_custom_activity_idx").on(t.customActivityId),
    index("activity_phrase_user_idx").on(t.userId),
  ],
);

/** Days are the learner's own calendar days, not the server's. */
export const dayPlans = pgTable(
  "day_plans",
  {
    id: id(),
    userId: userId(),
    date: date("date", { mode: "string" }).notNull(),
    language: learningLanguageEnum("language").notNull(),
    activityId: text("activity_id").notNull(),
    followedUp: boolean("followed_up").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    unique("day_plan_unique").on(t.userId, t.language, t.date, t.activityId),
  ],
);

export const dayPlanPhrases = pgTable(
  "day_plan_phrases",
  {
    planId: bigint("plan_id", { mode: "number" })
      .notNull()
      .references(() => dayPlans.id, { onDelete: "cascade" }),
    phraseId: phraseId(),
    sortOrder: integer("sort_order").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.planId, t.phraseId] }),
    index("day_plan_phrase_phrase_idx").on(t.phraseId),
  ],
);

export const usedPhrases = pgTable(
  "used_phrases",
  {
    userId: userId(),
    phraseId: phraseId(),
    usedOn: date("used_on", { mode: "string" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.phraseId] })],
);

export const phraseCards = pgTable(
  "phrase_cards",
  {
    id: id(),
    userId: userId(),
    phraseId: phraseId(),
    /** 0 until the first review, then the step of the review schedule. */
    stage: integer("stage").notNull().default(0),
    dueOn: date("due_on", { mode: "string" }).notNull(),
    /** Kept when the learner removes it, or its reviews would leave the streak. */
    removedAt: timestamp("removed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    unique("phrase_card_unique").on(t.userId, t.phraseId),
    check("phrase_card_stage", sql`${t.stage} >= 0`),
  ],
);

/** At most one review per card and day, which makes resending one harmless. */
export const phraseReviews = pgTable(
  "phrase_reviews",
  {
    cardId: bigint("card_id", { mode: "number" })
      .notNull()
      .references(() => phraseCards.id, { onDelete: "cascade" }),
    reviewedOn: date("reviewed_on", { mode: "string" }).notNull(),
    rating: reviewRatingEnum("rating").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.cardId, t.reviewedOn] })],
);
