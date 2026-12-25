import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

import { LEARNING_LANGUAGES, type LearningLanguage } from "./types";

export const useLearningLanguageStore = createPersistedStore({
  name: "learningLanguage",
  version: 2,
  schema: z.object({ language: z.enum(LEARNING_LANGUAGES) }),
  initialState: { language: "ja" as LearningLanguage },
  migrate: () => ({ language: "ja" as LearningLanguage }),
  actions: (set) => ({
    choose(language: LearningLanguage) {
      set({ language });
    },
  }),
});

export function useLearningLanguage(): LearningLanguage {
  return useLearningLanguageStore((state) => state.language);
}

export function useSetLearningLanguage() {
  return useLearningLanguageStore((state) => state.actions.choose);
}
