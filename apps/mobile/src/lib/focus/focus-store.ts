import { jlptLevelSchema, type JlptLevel } from "@ie307/contracts";
import { z } from "zod";

import { keepPerAccount } from "@/lib/auth/per-account";
import { createPersistedStore } from "@/lib/persisted-store";

export const SESSION_MS = 15 * 60_000;
export const GOAL_LIMIT = 100;
export const NOTE_LIMIT = 500;

export const WORD_TARGET = 10;
const vocabularyGoal = z.object({
  level: jlptLevelSchema,
  correctIds: z.array(z.string()).max(WORD_TARGET),
});
const details = z.object({
  goal: z.union([z.string().min(1).max(GOAL_LIMIT), vocabularyGoal]),
  note: z.string().max(NOTE_LIMIT),
});
const activeSchema = details.extend({
  remainingMs: z.number().int().min(0).max(SESSION_MS),
  deadline: z.number().int().nullable(),
  finishedAt: z.number().int().nullable(),
});
const entrySchema = details.extend({
  finishedAt: z.number().int(),
  elapsedMs: z.number().int().min(0).max(SESSION_MS),
  completed: z.boolean(),
});
export type ActiveSession = z.infer<typeof activeSchema>;
export type JournalEntry = z.infer<typeof entrySchema>;
const schema = z.object({
  active: activeSchema.nullable(),
  journal: z.array(entrySchema),
});

export function remainingTime(session: ActiveSession, now: number) {
  if (session.deadline === null) return session.remainingMs;
  return Math.max(0, Math.min(session.remainingMs, session.deadline - now));
}

export function recentEntries(journal: JournalEntry[], now: number) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  return journal.filter(({ finishedAt }) => finishedAt >= start.getTime());
}

export const useFocusStore = createPersistedStore({
  name: "jlptFocus",
  version: 1,
  schema,
  initialState: { active: null, journal: [] } as z.infer<typeof schema>,
  actions: (set, get) => ({
    start(target: string | { level: JlptLevel }) {
      if (get().active) return;
      const goal =
        typeof target === "string"
          ? target.trim()
          : { level: target.level, correctIds: [] };
      if (typeof goal === "string" && (!goal || goal.length > GOAL_LIMIT))
        return;
      set({
        active: {
          goal,
          note: "",
          remainingMs: SESSION_MS,
          deadline: Date.now() + SESSION_MS,
          finishedAt: null,
        },
      });
    },
    recordCorrectWord(level: JlptLevel, id: string) {
      const { active } = get();
      if (!active || active.deadline === null || active.deadline <= Date.now())
        return;
      const { goal } = active;
      if (
        typeof goal === "string" ||
        goal.level !== level ||
        goal.correctIds.length >= WORD_TARGET ||
        goal.correctIds.includes(id)
      )
        return;
      set({
        active: {
          ...active,
          goal: { ...goal, correctIds: [...goal.correctIds, id] },
        },
      });
    },
    pause() {
      const { active } = get();
      if (!active || active.deadline === null) return;
      set({
        active: {
          ...active,
          remainingMs: remainingTime(active, Date.now()),
          deadline: null,
        },
      });
    },
    resume() {
      const { active } = get();
      if (
        !active ||
        active.finishedAt !== null ||
        active.deadline !== null ||
        active.remainingMs === 0
      )
        return;
      set({ active: { ...active, deadline: Date.now() + active.remainingMs } });
    },
    finish() {
      const { active } = get();
      if (!active || active.finishedAt !== null) return;
      const now = Date.now();
      set({
        active: {
          ...active,
          remainingMs: remainingTime(active, now),
          deadline: null,
          finishedAt: Math.min(now, active.deadline ?? now),
        },
      });
    },
    setNote(note: string) {
      const { active } = get();
      if (active && note.length <= NOTE_LIMIT)
        set({ active: { ...active, note } });
    },
    save(completed: boolean) {
      const { active, journal } = get();
      if (!active) return;
      const now = Date.now();
      if (active.finishedAt === null && remainingTime(active, now) > 0) return;
      const entry = {
        goal: active.goal,
        note: active.note.trim(),
        completed:
          typeof active.goal === "string"
            ? completed
            : active.goal.correctIds.length === WORD_TARGET,
        elapsedMs: SESSION_MS - remainingTime(active, now),
        finishedAt: active.finishedAt ?? active.deadline ?? now,
      };
      set({ active: null, journal: [entry, ...recentEntries(journal, now)] });
    },
  }),
});

keepPerAccount(useFocusStore);
