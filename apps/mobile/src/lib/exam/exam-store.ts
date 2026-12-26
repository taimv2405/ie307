import {
  examModeSchema,
  type ExamMode,
  jlptLevelSchema,
  type JlptLevel,
} from "@ie307/contracts";
import { z } from "zod";

import { keepPerAccount } from "@/lib/auth/per-account";
import { createPersistedStore } from "@/lib/persisted-store";

export const PASS_THRESHOLD_PERCENT = 60;
const MAX_ATTEMPTS = 100;

const examAttemptSchema = z.object({
  id: z.string(),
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
export type ExamAttempt = z.infer<typeof examAttemptSchema>;

const examProgressSchema = z.object({
  attempts: z.array(examAttemptSchema),
  /** Questions whose last answer was wrong, and those where it was right. */
  mistakeIds: z.array(z.string()),
  correctIds: z.array(z.string()).default([]),
});
type ExamProgressState = z.infer<typeof examProgressSchema>;

const INITIAL_PROGRESS: ExamProgressState = {
  attempts: [],
  mistakeIds: [],
  correctIds: [],
};

export const useExamProgressStore = createPersistedStore({
  name: "jlptExamProgress",
  version: 1,
  schema: examProgressSchema,
  initialState: INITIAL_PROGRESS,
  actions: (set, get) => ({
    recordResult(params: {
      paperId?: string | null;
      paperTitle?: string | null;
      level: JlptLevel;
      mode: ExamMode;
      correct: number;
      total: number;
      durationSec: number;
      wrongIds: string[];
      correctIds: string[];
    }) {
      const percentage = Math.round((params.correct / params.total) * 100);
      const attempt: ExamAttempt = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        paperId: params.paperId ?? null,
        paperTitle: params.paperTitle ?? null,
        level: params.level,
        mode: params.mode,
        correct: params.correct,
        total: params.total,
        percentage,
        passed: percentage >= PASS_THRESHOLD_PERCENT,
        durationSec: Math.max(1, Math.round(params.durationSec)),
        completedAt: new Date().toISOString(),
      };

      const mistakes = new Set(get().mistakeIds);
      const known = new Set(get().correctIds);
      for (const id of params.wrongIds) {
        mistakes.add(id);
        known.delete(id);
      }
      for (const id of params.correctIds) {
        known.add(id);
        mistakes.delete(id);
      }

      set({
        attempts: [attempt, ...get().attempts].slice(0, MAX_ATTEMPTS),
        mistakeIds: [...mistakes],
        correctIds: [...known],
      });

      return attempt;
    },
    clearHistory() {
      set({ attempts: [] });
    },
  }),
});

keepPerAccount(useExamProgressStore);
