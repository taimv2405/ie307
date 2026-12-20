import { z } from "zod";

const score = z.number().min(0).max(100);
export const speakingRequestSchema = z.object({
  referenceText: z.string().trim().min(1).max(500),
});
export const speakingAssessmentSchema = z.object({
  provider: z.enum(["openpronounce", "mock"]),
  reliable: z.boolean(),
  assessmentMode: z.enum(["full", "partial", "retry"]).optional(),
  content: z
    .object({
      edits: z.array(
        z.object({
          kind: z.enum(["match", "substitution", "deletion", "insertion"]),
          expected: z.string().nullable(),
          heard: z.string().nullable(),
        }),
      ),
      substitutions: z.number().int().nonnegative(),
      deletions: z.number().int().nonnegative(),
      insertions: z.number().int().nonnegative(),
      wordErrorRate: z.number().nonnegative().nullable(),
    })
    .nullable()
    .optional(),
  missingWords: z
    .array(
      z.object({
        position: z.number().int().nonnegative(),
        word: z.string(),
        confidence: z.number().min(0).max(1).nullable(),
      }),
    )
    .optional(),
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

export const speakingGroupSchema = z.object({
  id: z.string().min(1),
  nameEn: z.string().min(1),
  nameVi: z.string().min(1),
  sortOrder: z.number().int().positive(),
});
export const speakingTopicSchema = speakingGroupSchema.extend({
  groupId: z.string().min(1),
});
export const speakingPhraseSchema = z.object({
  id: z.string().min(1),
  topicId: z.string().min(1),
  english: z.string().min(1).max(500),
  vietnamese: z.string().min(1),
  difficulty: z.enum(["A1", "A2", "B1", "B2"]),
  audioUrl: z.string().nullable(),
  sortOrder: z.number().int().positive(),
  isActive: z.literal(true),
});
export const speakingGroupsSchema = z.array(speakingGroupSchema);
export const speakingTopicsSchema = z.array(speakingTopicSchema);
export const speakingPhrasesSchema = z.array(speakingPhraseSchema);
export type SpeakingGroup = z.infer<typeof speakingGroupSchema>;
export type SpeakingTopic = z.infer<typeof speakingTopicSchema>;
export type SpeakingPhrase = z.infer<typeof speakingPhraseSchema>;
