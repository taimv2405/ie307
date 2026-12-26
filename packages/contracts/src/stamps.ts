import { z } from "zod";

import { cityIdSchema } from "./cities.js";

export const cityStampSchema = z.object({
  city: cityIdSchema,
  stampedAt: z.string(),
  /** Who the learner talked with; null once that account is gone. */
  partner: z
    .object({ id: z.number().int().positive(), name: z.string() })
    .nullable(),
});
export type CityStamp = z.infer<typeof cityStampSchema>;

/** Keeps what it knows, so an app older than the server skips new cities. */
function knownOnly<T extends z.ZodType>(schema: T) {
  return z
    .array(z.unknown())
    .catch([])
    .transform((items) =>
      items.flatMap((item): z.infer<T>[] => {
        const known = schema.safeParse(item);
        return known.success ? [known.data] : [];
      }),
    );
}

/** The learner's own stamp book, newest first. */
export const stampBookResponseSchema = z.object({
  stamps: knownOnly(cityStampSchema),
});
export type StampBookResponse = z.infer<typeof stampBookResponseSchema>;

/** What others see: the places, but not who the learner talked with. */
export const shownStampSchema = cityStampSchema.omit({ partner: true });
export type ShownStamp = z.infer<typeof shownStampSchema>;

export const shownStampsSchema = z
  .object({
    count: z.number().int().nonnegative(),
    shown: knownOnly(shownStampSchema),
  })
  // From a server without a stamp book.
  .catch({ count: 0, shown: [] });
export type ShownStamps = z.infer<typeof shownStampsSchema>;
