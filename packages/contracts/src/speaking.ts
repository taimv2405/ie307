import { z } from "zod";

const score = z.number().min(0).max(100);
export const speakingRequestSchema = z.object({
  referenceText: z.string().trim().min(1).max(500),
});
export const speakingAssessmentSchema = z.object({
  provider: z.enum(["openpronounce", "mock"]),
  reliable: z.boolean(),
  scores: z
    .object({
      overall: score,
      accuracy: score,
      fluency: score,
      prosody: score,
    })
    .nullable(),
  transcript: z.string(),
  reasons: z.array(z.string()),
  words: z.array(
    z.object({
      position: z.number().int().nonnegative(),
      word: z.string(),
      mispronounced: z.boolean(),
      start: z.number().nullable(),
      end: z.number().nullable(),
      phonemes: z.array(
        z.object({
          expected: z.string(),
          heard: z.string(),
          confidence: z.number().nullable().optional(),
        }),
      ),
    }),
  ),
});
export type SpeakingAssessment = z.infer<typeof speakingAssessmentSchema>;
