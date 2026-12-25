import { z } from "zod";

export const readingSummarySchema = z.object({
  id: z.number(),
  title: z.string().nullable(),
  createdAt: z.iso.datetime(),
  sentenceCount: z.number(),
  preview: z.string().nullable(),
});

export type ReadingSummary = z.infer<typeof readingSummarySchema>;

export const sentenceSchema = z.object({
  id: z.number(),
  sortOrder: z.number(),
  text: z.string(),
});

export type Sentence = z.infer<typeof sentenceSchema>;

export const readingSchema = z.object({
  id: z.number(),
  title: z.string().nullable(),
  createdAt: z.iso.datetime(),
  sentences: z.array(sentenceSchema),
});

export type Reading = z.infer<typeof readingSchema>;

export const createReadingSchema = z.object({
  title: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  text: z.string().trim().min(1),
});

export type CreateReadingInput = z.input<typeof createReadingSchema>;
export type CreateReading = z.output<typeof createReadingSchema>;
