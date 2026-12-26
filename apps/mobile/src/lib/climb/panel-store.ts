import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

/** Whether the learner put the panel away to see more of the map. */
export const useClimbPanelStore = createPersistedStore({
  name: "climbPanel",
  version: 1,
  schema: z.object({ isHidden: z.boolean() }),
  initialState: { isHidden: false },
  actions: (set) => ({
    setHidden(isHidden: boolean) {
      set({ isHidden });
    },
  }),
});
