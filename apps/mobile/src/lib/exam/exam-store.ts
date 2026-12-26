import {
  examModeSchema,
  type ExamMode,
  type ExamQuestion,
  jlptLevelSchema,
  type JlptLevel,
} from "@ie307/contracts";
import { z } from "zod";
import { create } from "zustand";

import { keepPerAccount } from "@/lib/auth/per-account";
import { createPersistedStore } from "@/lib/persisted-store";

export const PASS_THRESHOLD_PERCENT = 60;
const MAX_ATTEMPTS = 30;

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
  mistakeIds: z.array(z.string()),
});
type ExamProgressState = z.infer<typeof examProgressSchema>;

const INITIAL_PROGRESS: ExamProgressState = {
  attempts: [],
  mistakeIds: [],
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

      const existingMistakes = new Set(get().mistakeIds);
      for (const id of params.wrongIds) {
        existingMistakes.add(id);
      }
      for (const id of params.correctIds) {
        existingMistakes.delete(id);
      }

      set({
        attempts: [attempt, ...get().attempts].slice(0, MAX_ATTEMPTS),
        mistakeIds: [...existingMistakes],
      });

      return attempt;
    },
    clearHistory() {
      set({ attempts: [] });
    },
  }),
});

keepPerAccount(useExamProgressStore);

export type ActiveExamSession = {
  id: string;
  startedAt: number;
  paperId?: string | null;
  paperTitle?: string | null;
  level: JlptLevel;
  mode: ExamMode;
  questions: ExamQuestion[];
  /** Non-null only for timed mock exams. */
  timeLimitSec: number | null;
};

type StartSessionInput = Omit<ActiveExamSession, "id" | "startedAt">;

type ActiveExamSessionStore = {
  session: ActiveExamSession | null;
  startSession: (session: StartSessionInput) => void;
  clearSession: () => void;
};

export const useActiveExamSessionStore = create<ActiveExamSessionStore>(
  (set) => ({
    session: null,
    startSession: (session) =>
      set({
        session: {
          ...session,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          startedAt: Date.now(),
        },
      }),
    clearSession: () => set({ session: null }),
  }),
);
