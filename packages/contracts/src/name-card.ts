import { z } from "zod";

import { cityIdSchema } from "./cities.js";

// A profile is shown as a 名刺, the two-sided name card people swap in Japan.

export const CARD_PAPERS = [
  "washi",
  "sakura",
  "matcha",
  "asagiri",
  "fuji",
  "ai",
  "sumi",
  "kinpaku",
  "ginpaku",
  "holo",
  // Won on the climb, see `CLIMB_RULES`.
  "unkai",
  "amanogawa",
  "ryugu",
  "kaizu",
  "ishibumi",
  "shinkai",
  "yogan",
  "naraku",
  "ryurin",
  "kaname",
  "koke",
  "kippu",
  /** The learner's cover art, printed over the whole card. */
  "cover",
] as const;
export type CardPaper = (typeof CARD_PAPERS)[number];

export const CARD_PATTERNS = [
  "seigaiha",
  "asanoha",
  "shippo",
  "ichimatsu",
  "yagasuri",
  "kikko",
  "uroko",
  // Won on the climb as well.
  "hoshi",
  "awa",
  "ami",
  "raimon",
  "unryu",
  "jishin",
  "karakusa",
  "senro",
] as const;
export type CardPattern = (typeof CARD_PATTERNS)[number];

export const CARD_FONTS = [
  "mincho",
  "brush",
  "marker",
  "poster",
  "pixel",
] as const;
export type CardFont = (typeof CARD_FONTS)[number];

export const SEAL_SHAPES = ["square", "round", "oval"] as const;
export type SealShape = (typeof SEAL_SHAPES)[number];

export const MAX_KANA_NAME = 20;
export const MAX_SEAL_TEXT = 3;
/** How many city stamps fit on the back of the card. */
export const MAX_CARD_STAMPS = 3;

/** Hiragana, katakana, the long vowel mark, the middle dot, and spaces. */
export const kanaNameSchema = z
  .string()
  .max(MAX_KANA_NAME)
  .regex(/^[\u3041-\u3096\u30a1-\u30fc ]*[\u3041-\u3096\u30a1-\u30fa]/)
  .regex(/^[\u3041-\u3096\u30a1-\u30fc ]+$/);

/** Kana or kanji, as cut into a real 判子. */
export const sealTextSchema = z
  .string()
  .regex(
    /^[\u3005\u3041-\u3096\u30a1-\u30fa\u30fc\u3400-\u4dbf\u4e00-\u9fff]{1,3}$/,
  );

export const nameCardSchema = z.object({
  paper: z.enum(CARD_PAPERS),
  pattern: z.enum(CARD_PATTERNS).nullable(),
  font: z.enum(CARD_FONTS),
  /** Null writes the learner's name in kana for them. */
  kana: kanaNameSchema.nullable(),
  seal: z.object({
    /** Null takes a sign from the learner's name. */
    text: sealTextSchema.nullable(),
    shape: z.enum(SEAL_SHAPES),
    /** White signs on red instead of red signs on paper. */
    filled: z.boolean(),
  }),
  /** Cities to show from the stamp book; none shows the newest ones. */
  stamps: z
    .array(cityIdSchema)
    .max(MAX_CARD_STAMPS)
    .refine((ids) => new Set(ids).size === ids.length, "Stamps repeat"),
});
export type NameCard = z.infer<typeof nameCardSchema>;

/** What everyone has before they make their own. */
export const DEFAULT_NAME_CARD: NameCard = {
  paper: "washi",
  pattern: "seigaiha",
  font: "mincho",
  kana: null,
  seal: { text: null, shape: "square", filled: true },
  stamps: [],
};

export const SEASONS = [
  "sakura",
  "hotaru",
  "momiji",
  "yuki",
  // Snow of the deep sea, won at the end of the climb. "auto" never picks it.
  "umiyuki",
] as const;
export type Season = (typeof SEASONS)[number];
/** What falls over the profile; "auto" follows the time of the year. */
export const profileSeasonSchema = z.enum(["auto", ...SEASONS]);
export type ProfileSeason = z.infer<typeof profileSeasonSchema>;
