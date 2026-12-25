import { type MaryHaunting, maryHauntingSchema } from "@ie307/contracts";
import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

const settingsSchema = z.object({
  haunting: maryHauntingSchema,
  hasQuietHours: z.boolean(),
});

export const useMarySettings = createPersistedStore({
  name: "marySettings",
  version: 1,
  schema: settingsSchema,
  initialState: { haunting: "ghost" as MaryHaunting, hasQuietHours: true },
  actions: (set) => ({
    setHaunting(haunting: MaryHaunting) {
      set({ haunting });
    },
    setQuietHours(hasQuietHours: boolean) {
      set({ hasQuietHours });
    },
  }),
});

const QUIET_FROM = 23;
const QUIET_TO = 7;

export function isQuietHour(now = new Date()) {
  const hour = now.getHours();
  return hour >= QUIET_FROM || hour < QUIET_TO;
}

export function isSilenced(pace: "live" | "slow", now = new Date()) {
  return (
    pace === "slow" &&
    useMarySettings.getState().hasQuietHours &&
    isQuietHour(now)
  );
}
