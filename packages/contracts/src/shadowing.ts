import { z } from "zod";
import { textSpanSchema } from "./today.js";

export const MAX_SHADOWING_LENGTH = 100;
export const MAX_SHADOWING_MS = 20_000;
export const SHADOWING_SAMPLE_RATE = 16_000;
export const MAX_SHADOWING_BYTES =
  (MAX_SHADOWING_MS / 1000 + 2) * SHADOWING_SAMPLE_RATE * 2;

export const shadowingRequestSchema = z.object({
  text: z.string().min(1).max(MAX_SHADOWING_LENGTH),
});
export type ShadowingRequest = z.infer<typeof shadowingRequestSchema>;

export const spokenWordSchema = textSpanSchema.extend({
  fromMs: z.number().int().nonnegative(),
  toMs: z.number().int().nonnegative(),
});
export type SpokenWord = z.infer<typeof spokenWordSchema>;

export const shadowingSampleSchema = z.object({
  audio: z.string().min(1),
  words: z.array(spokenWordSchema),
});
export type ShadowingSample = z.infer<typeof shadowingSampleSchema>;

export const SHADOWED_WORD_RESULTS = ["clear", "again", "missed"] as const;
export const shadowedWordResultSchema = z.enum(SHADOWED_WORD_RESULTS);
export type ShadowedWordResult = z.infer<typeof shadowedWordResultSchema>;

const scoreSchema = z.number().int().min(0).max(100);

export const shadowedWordSchema = textSpanSchema.extend({
  result: shadowedWordResultSchema,
  score: scoreSchema,
  heardAt: spokenWordSchema.pick({ fromMs: true, toMs: true }).nullable(),
});
export type ShadowedWord = z.infer<typeof shadowedWordSchema>;

export const shadowingScoresSchema = z.object({
  total: scoreSchema,
  accuracy: scoreSchema,
  fluency: scoreSchema,
  completeness: scoreSchema,
});
export type ShadowingScores = z.infer<typeof shadowingScoresSchema>;

export const shadowingResultSchema = z.object({
  scores: shadowingScoresSchema.nullable(),
  words: z.array(shadowedWordSchema),
});
export type ShadowingResult = z.infer<typeof shadowingResultSchema>;
