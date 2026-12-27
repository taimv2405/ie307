import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth.schema.js";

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

export const wordLookups = pgTable(
  "word_lookups",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => `lookup-${randomUUID()}`),
    sentenceId: bigint("sentence_id", { mode: "number" })
      .notNull()
      .references(() => sentences.id, { onDelete: "cascade" }),
    wordIndexes: integer("word_indexes").array().notNull(),
    headword: text("headword").notNull(),
    pronunciation: text("pronunciation"),
    meaning: text("meaning"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique().on(t.sentenceId, t.wordIndexes)],
);

// The English speaking practice is gone. Its tables stay until a migration of
// their own drops them, because the server may still hold what learners did.
export const speakingGroups = pgTable("speaking_groups", {
  id: text("id").primaryKey(),
  nameEn: text("name_en").notNull(),
  nameVi: text("name_vi").notNull(),
  sortOrder: integer("sort_order").notNull().unique(),
});

export const speakingTopics = pgTable(
  "speaking_topics",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id")
      .notNull()
      .references(() => speakingGroups.id, { onDelete: "restrict" }),
    nameEn: text("name_en").notNull(),
    nameVi: text("name_vi").notNull(),
    sortOrder: integer("sort_order").notNull(),
  },
  (t) => [unique().on(t.groupId, t.sortOrder)],
);

export const speakingPhrases = pgTable(
  "speaking_phrases",
  {
    id: text("id").primaryKey(),
    topicId: text("topic_id")
      .notNull()
      .references(() => speakingTopics.id, { onDelete: "restrict" }),
    english: text("english").notNull(),
    vietnamese: text("vietnamese").notNull(),
    difficulty: text("difficulty", {
      enum: ["A1", "A2", "B1", "B2"],
    }).notNull(),
    audioUrl: text("audio_url"),
    sortOrder: integer("sort_order").notNull(),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [
    unique().on(t.topicId, t.sortOrder),
    check(
      "speaking_phrase_difficulty",
      sql`${t.difficulty} in ('A1', 'A2', 'B1', 'B2')`,
    ),
    check(
      "speaking_phrase_text",
      sql`length(trim(${t.english})) between 1 and 500 and length(trim(${t.vietnamese})) > 0`,
    ),
  ],
);

export const speakingAttempts = pgTable(
  "speaking_attempts",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    phraseId: text("phrase_id")
      .notNull()
      .references(() => speakingPhrases.id, { onDelete: "restrict" }),
    sessionId: uuid("session_id").notNull(),
    requestId: uuid("request_id").defaultRandom().notNull(),
    stage: text("stage", {
      enum: ["baseline", "word", "chunk", "sentence"],
    }).notNull(),
    referenceText: text("reference_text").notNull(),
    provider: text("provider").notNull(),
    modelVersion: text("model_version"),
    reliable: boolean("reliable").notNull(),
    overallScore: real("overall_score"),
    accuracyScore: real("accuracy_score"),
    fluencyScore: real("fluency_score"),
    prosodyScore: real("prosody_score"),
    assessmentDetails: jsonb("assessment_details").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("speaking_attempt_user_request_unique").on(t.userId, t.requestId),
    index("speaking_attempt_user_created_idx").on(t.userId, t.createdAt),
    index("speaking_attempt_phrase_idx").on(t.phraseId),
    index("speaking_attempt_session_idx").on(t.userId, t.sessionId),
    check(
      "speaking_attempt_stage",
      sql`${t.stage} in ('baseline', 'word', 'chunk', 'sentence')`,
    ),
    check(
      "speaking_attempt_scores",
      sql`(
        ${t.reliable} and
        ${t.overallScore} is not null and ${t.overallScore} between 0 and 100 and
        ${t.accuracyScore} is not null and ${t.accuracyScore} between 0 and 100 and
        ${t.fluencyScore} is not null and ${t.fluencyScore} between 0 and 100 and
        ${t.prosodyScore} is not null and ${t.prosodyScore} between 0 and 100
      ) or (
        not ${t.reliable} and
        ${t.overallScore} is null and ${t.accuracyScore} is null and
        ${t.fluencyScore} is null and ${t.prosodyScore} is null
      )`,
    ),
  ],
);
