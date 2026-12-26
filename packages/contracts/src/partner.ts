import { z } from "zod";
import { shownCitySchema } from "./cities.js";
import { jlptLevelSchema } from "./exam.js";
import { shownLookSchema } from "./look.js";

export const chatPartnerSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  avatarUrl: z.string().nullable(),
  look: shownLookSchema,
  level: jlptLevelSchema,
  isOnline: z.boolean(),
  city: shownCitySchema,
  /** A practice partner played by the app, not a person. */
  isAi: z.boolean(),
});
export type ChatPartner = z.infer<typeof chatPartnerSchema>;
