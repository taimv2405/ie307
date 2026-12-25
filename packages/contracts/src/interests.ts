import { z } from "zod";

export const INTERESTS = [
  "anime",
  "manga",
  "music",
  "movies",
  "games",
  "books",
  "food",
  "cooking",
  "travel",
  "culture",
  "sports",
  "technology",
  "photography",
  "fashion",
  "pets",
  "nature",
] as const;
export const interestIdSchema = z.enum(INTERESTS);
export type InterestId = z.infer<typeof interestIdSchema>;

export const MAX_INTERESTS = 5;

/** What a learner likes, on their profile. */
export const interestsSchema = z
  .array(interestIdSchema)
  .max(MAX_INTERESTS)
  .refine((ids) => new Set(ids).size === ids.length, "Interests repeat");

/** In responses, an app older than the server skips what it doesn't know. */
export const shownInterestsSchema = z
  .array(z.unknown())
  .catch([])
  .transform((ids) =>
    ids.flatMap((id) => interestIdSchema.safeParse(id).data ?? []),
  );
