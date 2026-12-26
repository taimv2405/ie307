import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { users } from "./auth.schema.js";

export const jlptLevelEnum = pgEnum("jlpt_level", [
  "N5",
  "N4",
  "N3",
  "N2",
  "N1",
]);

export const jlptSectionEnum = pgEnum("jlpt_section", [
  "vocab",
  "grammar",
  "reading",
  "listening",
]);

/** Real JLPT exam papers organized by level, year, and session (July / Dec). */
export const examPapers = pgTable(
  "exam_papers",
  {
    id: text("id").primaryKey(),
    level: jlptLevelEnum("level").notNull(),
    year: integer("year").notNull(),
    month: integer("month"),
    title: text("title").notNull(),
    source: text("source").notNull(),
    timeLimitSec: integer("time_limit_sec").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("exam_paper_level_year_idx").on(t.level, t.year, t.month)],
);

/** Individual JLPT questions belonging to an exam paper. */
export const examQuestions = pgTable(
  "exam_questions",
  {
    id: text("id").primaryKey(),
    paperId: text("paper_id")
      .notNull()
      .references(() => examPapers.id, { onDelete: "cascade" }),
    level: jlptLevelEnum("level").notNull(),
    section: jlptSectionEnum("section").notNull(),
    questionNumber: integer("question_number").notNull(),
    questionType: text("question_type"),
    prompt: text("prompt").notNull(),
    passage: text("passage"),
    audioText: text("audio_text"),
    furigana: text("furigana"),
    options: jsonb("options").$type<string[]>().notNull(),
    correctIndex: integer("correct_index").notNull(),
    explanationVi: text("explanation_vi").notNull(),
    explanationEn: text("explanation_en").notNull(),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [
    index("exam_question_paper_idx").on(t.paperId, t.questionNumber),
    index("exam_question_level_section_idx").on(t.level, t.section),
  ],
);

/** Learner exam submissions persisted per account. */
export const examAttempts = pgTable(
  "exam_attempts",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Chosen by the app. Attempts from older versions have none. */
    requestId: text("request_id"),
    paperId: text("paper_id").references(() => examPapers.id, {
      onDelete: "set null",
    }),
    level: jlptLevelEnum("level").notNull(),
    mode: text("mode").notNull(),
    correct: integer("correct").notNull(),
    total: integer("total").notNull(),
    percentage: integer("percentage").notNull(),
    passed: boolean("passed").notNull(),
    durationSec: integer("duration_sec").notNull(),
    wrongQuestionIds: jsonb("wrong_question_ids").$type<string[]>().notNull(),
    correctQuestionIds: jsonb("correct_question_ids")
      .$type<string[]>()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("exam_attempt_user_request_unique").on(t.userId, t.requestId),
    index("exam_attempt_user_level_idx").on(t.userId, t.level),
  ],
);
