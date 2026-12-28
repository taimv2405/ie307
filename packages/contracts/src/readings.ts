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

export const MAX_READING_TITLE_LENGTH = 200;
export const MAX_READING_TEXT_LENGTH = 20_000;

export const createReadingSchema = z.object({
  title: z
    .string()
    .trim()
    .max(MAX_READING_TITLE_LENGTH)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  text: z.string().trim().min(1).max(MAX_READING_TEXT_LENGTH),
});

export type CreateReadingInput = z.input<typeof createReadingSchema>;
export type CreateReading = z.output<typeof createReadingSchema>;

export const wordLookupRequestSchema = z.object({
  start: z.number().int().nonnegative(),
  meaningIn: z.enum(["vi", "en"]).default("vi"),
});

export type WordLookupRequest = z.infer<typeof wordLookupRequestSchema>;

export const wordLookupSchema = z.object({
  phraseId: z.string().min(1).nullable(),
  meaning: z.string().min(1),
  translation: z.string().min(1),
});

export type WordLookup = z.infer<typeof wordLookupSchema>;

export const saveReadingWordRequestSchema = wordLookupRequestSchema.extend({
  phraseId: z.string().min(1).max(200),
  meaningIn: z.enum(["vi", "en"]),
});

export type SaveReadingWordRequest = z.infer<
  typeof saveReadingWordRequestSchema
>;
