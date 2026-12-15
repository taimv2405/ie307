import { z } from "zod";

export const readingSummarySchema = z.object({
  id: z.number(),
  title: z.string().nullable(),
  createdAt: z.iso.datetime(),
  sentenceCount: z.number(),
  preview: z.string().nullable(),
});

export type ReadingSummary = z.infer<typeof readingSummarySchema>;
