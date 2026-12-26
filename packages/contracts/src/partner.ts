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
});
export type ChatPartner = z.infer<typeof chatPartnerSchema>;
