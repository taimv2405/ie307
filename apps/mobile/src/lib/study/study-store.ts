import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

const studyProgressSchema = z.object({
  learnedIds: z.array(z.string()),
});

export const useStudyProgressStore = createPersistedStore({
  name: "jlptStudyProgress",
  version: 1,
  schema: studyProgressSchema,
  initialState: { learnedIds: [] as string[] },
  actions: (set, get) => ({
    toggleLearned(id: string) {
      const current = new Set(get().learnedIds);
      if (current.has(id)) {
        current.delete(id);
      } else {
        current.add(id);
      }
      set({ learnedIds: [...current] });
    },
  }),
});
