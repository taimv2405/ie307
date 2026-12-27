import { z } from "zod";

import { keepPerAccount } from "@/lib/auth/per-account";
import { createPersistedStore } from "@/lib/persisted-store";

export const useIntroStore = createPersistedStore({
  name: "appIntro",
  version: 1,
  schema: z.object({
    hasSeenIntro: z.boolean(),
  }),
  initialState: {
    hasSeenIntro: false,
  },
  actions: (set) => ({
    markSeen() {
      set({ hasSeenIntro: true });
    },
    reset() {
      set({ hasSeenIntro: false });
    },
  }),
});

keepPerAccount(useIntroStore);

export function useHasSeenIntro() {
  return useIntroStore((state) => state.hasSeenIntro);
}
