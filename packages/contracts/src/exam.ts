import { z } from "zod";

export const JLPT_LEVELS = ["N5", "N4", "N3", "N2", "N1"] as const;
export const jlptLevelSchema = z.enum(JLPT_LEVELS);
export type JlptLevel = z.infer<typeof jlptLevelSchema>;

export const JLPT_SECTIONS = [
  "vocab",
  "grammar",
  "reading",
  "listening",
] as const;
export const jlptSectionSchema = z.enum(JLPT_SECTIONS);
export type JlptSection = z.infer<typeof jlptSectionSchema>;

export const EXAM_MODES = [
  "paper",
  "vocab",
  "grammar",
  "reading",
  "listening",
  "mock",
  "mistakes",
] as const;
export const examModeSchema = z.enum(EXAM_MODES);
export type ExamMode = z.infer<typeof examModeSchema>;

export const examSectionCountsSchema = z.object({
  vocab: z.number().int().nonnegative(),
  grammar: z.number().int().nonnegative(),
  reading: z.number().int().nonnegative(),
  listening: z.number().int().nonnegative(),
});
export type ExamSectionCounts = z.infer<typeof examSectionCountsSchema>;

export const examQuestionSchema = z.object({
  id: z.string().min(1),
  paperId: z.string().min(1).optional(),
  level: jlptLevelSchema,
  section: jlptSectionSchema,
  /** Exam paper reference label, e.g. "JLPT N5 · 12/2012". */
  paperLabel: z.string().min(1),
  questionNumber: z.number().int().positive().optional(),
  questionType: z.string().nullable().optional(),
  prompt: z.string().min(1),
  passage: z.string().nullable().optional(),
  audioText: z.string().nullable().optional(),
  furigana: z.string().nullable().optional(),
  options: z.array(z.string().min(1)).min(3).max(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationVi: z.string().min(1),
  explanationEn: z.string().min(1),
});
export type ExamQuestion = z.infer<typeof examQuestionSchema>;

export const examPaperSummarySchema = z.object({
  id: z.string().min(1),
  level: jlptLevelSchema,
  year: z.number().int().min(1990).max(2100),
  month: z.number().int().min(1).max(12).nullable(),
  title: z.string().min(1),
  source: z.string().min(1),
  timeLimitSec: z.number().int().positive(),
  questionCount: z.number().int().nonnegative(),
  sectionCounts: examSectionCountsSchema,
});
export type ExamPaperSummary = z.infer<typeof examPaperSummarySchema>;

export const examPapersResponseSchema = z.object({
  level: jlptLevelSchema,
  papers: z.array(examPaperSummarySchema),
  totalQuestions: z.number().int().nonnegative(),
  sectionCounts: examSectionCountsSchema,
});
export type ExamPapersResponse = z.infer<typeof examPapersResponseSchema>;

export const examPaperQuestionsResponseSchema = z.object({
  paper: examPaperSummarySchema,
  questions: z.array(examQuestionSchema),
});
export type ExamPaperQuestionsResponse = z.infer<
  typeof examPaperQuestionsResponseSchema
>;

export const examQuestionsResponseSchema = z.object({
  questions: z.array(examQuestionSchema),
});
export type ExamQuestionsResponse = z.infer<typeof examQuestionsResponseSchema>;

export const examAttemptRecordSchema = z.object({
  id: z.string().min(1),
  paperId: z.string().nullable().optional(),
  paperTitle: z.string().nullable().optional(),
  level: jlptLevelSchema,
  mode: examModeSchema,
  correct: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  percentage: z.number().int().min(0).max(100),
  passed: z.boolean(),
  durationSec: z.number().int().nonnegative(),
  completedAt: z.string(),
});
export type ExamAttemptRecord = z.infer<typeof examAttemptRecordSchema>;

export const createExamAttemptRequestSchema = z.object({
  /** The same every time an attempt is sent again, so it only counts once. */
  requestId: z.string().min(1).max(64).optional(),
  /** When it was finished, for one that is sent later. */
  completedAt: z.iso.datetime().optional(),
  paperId: z.string().min(1).nullable().optional(),
  level: jlptLevelSchema,
  mode: examModeSchema,
  correct: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  durationSec: z.number().int().nonnegative(),
  wrongQuestionIds: z.array(z.string().min(1)).max(200),
  correctQuestionIds: z.array(z.string().min(1)).max(200),
});
export type CreateExamAttemptRequest = z.infer<
  typeof createExamAttemptRequestSchema
>;

/** The questions of a skill the learner has answered, by their last answer. */
export const examSkillScoreSchema = z.object({
  section: jlptSectionSchema,
  correct: z.number().int().nonnegative(),
  total: z.number().int().positive(),
});
export type ExamSkillScore = z.infer<typeof examSkillScoreSchema>;

export const examAttemptsResponseSchema = z.object({
  attempts: z.array(examAttemptRecordSchema),
  mistakeIds: z.array(z.string()),
  /** Leaves out skills without answers. A server from before this has none. */
  skills: z.array(examSkillScoreSchema).default([]),
});
export type ExamAttemptsResponse = z.infer<typeof examAttemptsResponseSchema>;
