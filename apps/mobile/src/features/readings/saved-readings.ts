import {
  type Reading,
  readingSchema,
  type ReadingSummary,
  readingSummarySchema,
} from "@ie307/contracts";
import { z } from "zod";

import { useAuthStore } from "@/lib/auth";
import { keepPerAccount } from "@/lib/auth/per-account";
import { createPersistedStore } from "@/lib/persisted-store";

/** A long one takes up to 20,000 characters, so not all of them are kept. */
export const MAX_SAVED_READINGS = 30;

export const useSavedReadingsStore = createPersistedStore({
  name: "savedReadings",
  version: 1,
  schema: z.object({
    /** Null until the list was loaded once. */
    list: z.array(readingSummarySchema).nullable(),
    /** The last opened one first. */
    opened: z.array(readingSchema),
  }),
  initialState: {
    list: null as ReadingSummary[] | null,
    opened: [] as Reading[],
  },
  actions: (set, get) => ({
    saveList(list: ReadingSummary[]) {
      const ids = new Set(list.map(({ id }) => id));
      set({ list, opened: get().opened.filter(({ id }) => ids.has(id)) });
    },
    saveOpened(reading: Reading) {
      const others = get().opened.filter(({ id }) => id !== reading.id);
      set({ opened: [reading, ...others].slice(0, MAX_SAVED_READINGS) });
    },
    remove(readingId: number) {
      const { list, opened } = get();
      set({
        list: list && list.filter(({ id }) => id !== readingId),
        opened: opened.filter(({ id }) => id !== readingId),
      });
    },
  }),
});

keepPerAccount(useSavedReadingsStore);

/**
 * The readings on this device, or null when the learner has changed accounts,
 * for example while an answer was coming.
 */
export function getSavedReadings(userId: string | undefined) {
  return userId !== undefined && useAuthStore.getState().user?.id === userId
    ? useSavedReadingsStore.getState()
    : null;
}
