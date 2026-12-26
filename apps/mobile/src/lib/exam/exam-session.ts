import {
  examModeSchema,
  examQuestionSchema,
  jlptLevelSchema,
} from "@ie307/contracts";
import { z } from "zod";
import { create } from "zustand";

import { keepPerAccount } from "@/lib/auth/per-account";
import { createPersistedStore } from "@/lib/persisted-store";

const examSessionSchema = z.object({
  id: z.string(),
  paperId: z.string().nullable().optional(),
  paperTitle: z.string().nullable().optional(),
  level: jlptLevelSchema,
  mode: examModeSchema,
  questions: z.array(examQuestionSchema),
  /** Non-null only for timed mock exams. */
  timeLimitSec: z.number().int().positive().nullable(),
});
export type ActiveExamSession = z.infer<typeof examSessionSchema>;

const examProgressSchema = z.object({
  /** The question on screen. */
  index: z.number().int().nonnegative(),
  /** The picked option by question id. */
  answers: z.record(z.string(), z.number().int().nonnegative()),
  /** Questions the learner wants to look at again. */
  flaggedIds: z.array(z.string()),
  spentSec: z.number().int().nonnegative(),
});
export type ExamProgress = z.infer<typeof examProgressSchema>;

export const NEW_PROGRESS: ExamProgress = {
  index: 0,
  answers: {},
  flaggedIds: [],
  spentSec: 0,
};

const examDraftSchema = z.object({
  session: examSessionSchema,
  progress: examProgressSchema,
});
/** An exam that was left halfway. */
export type ExamDraft = z.infer<typeof examDraftSchema>;

/** Each one holds its questions, so only a few are kept. */
const MAX_DRAFTS = 3;

export const useExamDraftStore = createPersistedStore({
  name: "jlptExamDrafts",
  version: 1,
  schema: z.object({ drafts: z.array(examDraftSchema) }),
  /** Newest first. */
  initialState: { drafts: [] as ExamDraft[] },
  actions: (set, get) => ({
    save(draft: ExamDraft) {
      const others = get().drafts.filter(
        ({ session }) => session.id !== draft.session.id,
      );
      set({ drafts: [draft, ...others].slice(0, MAX_DRAFTS) });
    },
    remove(id: string) {
      set({ drafts: get().drafts.filter(({ session }) => session.id !== id) });
    },
  }),
});

keepPerAccount(useExamDraftStore);

type ActiveExamSessionStore = {
  session: ActiveExamSession | null;
  /** Where the session starts from. */
  progress: ExamProgress;
  startSession: (session: Omit<ActiveExamSession, "id">) => void;
  resumeDraft: (draft: ExamDraft) => void;
  clearSession: () => void;
};

export const useActiveExamSessionStore = create<ActiveExamSessionStore>(
  (set) => ({
    session: null,
    progress: NEW_PROGRESS,
    startSession: (session) =>
      set({
        session: {
          ...session,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        },
        progress: NEW_PROGRESS,
      }),
    resumeDraft: ({ session, progress }) => set({ session, progress }),
    clearSession: () => set({ session: null, progress: NEW_PROGRESS }),
  }),
);
