import { z } from "zod";

import { keepPerAccount } from "@/lib/auth/per-account";
import { createPersistedStore } from "@/lib/persisted-store";

const studyProgressSchema = z.object({
  learnedIds: z.array(z.string()),
  /** Kanji that were written from memory. Not saved by older versions. */
  writtenIds: z.array(z.string()).default([]),
});

export const useStudyProgressStore = createPersistedStore({
  name: "jlptStudyProgress",
  version: 1,
  schema: studyProgressSchema,
  initialState: { learnedIds: [] as string[], writtenIds: [] as string[] },
  actions: (set, get) => ({
    setLearned(id: string, learned: boolean) {
      const others = get().learnedIds.filter((learnedId) => learnedId !== id);
      set({ learnedIds: learned ? [...others, id] : others });
    },
    toggleLearned(id: string) {
      const current = new Set(get().learnedIds);
      if (current.has(id)) {
        current.delete(id);
      } else {
        current.add(id);
      }
      set({ learnedIds: [...current] });
    },
    addWritten(id: string) {
      const { writtenIds } = get();
      if (!writtenIds.includes(id)) set({ writtenIds: [...writtenIds, id] });
    },
  }),
});

keepPerAccount(useStudyProgressStore);
