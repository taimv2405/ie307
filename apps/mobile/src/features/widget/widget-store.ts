import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

import type { WidgetReview } from "./widget-review";

const widgetReviewSchema = z.object({
  accountKey: z.string(),
  date: z.string(),
  revealedId: z.string().nullable(),
  forgottenIds: z.array(z.string()),
});

export const useWidgetStore = createPersistedStore({
  name: "reviewWidget",
  version: 1,
  schema: z.object({ review: widgetReviewSchema.nullable() }),
  initialState: { review: null as WidgetReview | null },
  actions: (set) => ({
    save(review: WidgetReview) {
      set({ review });
    },
  }),
});
