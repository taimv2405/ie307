import { type ClimbResponse, climbResponseSchema } from "@ie307/contracts";
import { z } from "zod";

import { useAuthStore } from "@/lib/auth";
import { keepPerAccount } from "@/lib/auth/per-account";
import { createPersistedStore } from "@/lib/persisted-store";

export const useSavedClimbStore = createPersistedStore({
  name: "savedClimb",
  version: 1,
  schema: z.object({ climb: climbResponseSchema.nullable() }),
  initialState: { climb: null as ClimbResponse | null },
  actions: (set) => ({
    save(climb: ClimbResponse) {
      set({ climb });
    },
  }),
});

keepPerAccount(useSavedClimbStore);

const isSignedIn = (userId: string | undefined) =>
  userId !== undefined && useAuthStore.getState().user?.id === userId;

export function getSavedClimb(userId: string | undefined) {
  if (!isSignedIn(userId)) return undefined;
  return useSavedClimbStore.getState().climb ?? undefined;
}

export function saveClimb(userId: string | undefined, climb: ClimbResponse) {
  if (isSignedIn(userId)) useSavedClimbStore.getState().actions.save(climb);
}
