import { toSearchText } from "@/lib/search-text";

import emojiData from "./emoji-data.json";

// Names and keywords in English, Vietnamese and Japanese: emojibase-data 18,
// MIT License (c) 2017-2019 Miles Johnson. The third value is the codepoint of
// the animated version in Noto Emoji, CC BY 4.0, Google.

export const EMOJI_CATEGORIES = [
  "smileys",
  "people",
  "nature",
  "food",
  "travel",
  "activities",
  "objects",
  "symbols",
  "flags",
] as const;
export type EmojiCategory = (typeof EMOJI_CATEGORIES)[number];

export type Emoji = {
  emoji: string;
  keywords: string;
  /** Set when the emoji can be sent as an animated sticker. */
  stickerId: string | null;
};

function readCategory(category: EmojiCategory): Emoji[] {
  return emojiData[category].map(([emoji, keywords, stickerId]) => ({
    emoji,
    keywords,
    stickerId: stickerId ?? null,
  }));
}

export const EMOJI_BY_CATEGORY = Object.fromEntries(
  EMOJI_CATEGORIES.map((category) => [category, readCategory(category)]),
) as Record<EmojiCategory, Emoji[]>;

const ALL_EMOJI = EMOJI_CATEGORIES.flatMap(
  (category) => EMOJI_BY_CATEGORY[category],
);
const EMOJI_BY_CHARACTER = new Map(ALL_EMOJI.map((item) => [item.emoji, item]));

export function findEmoji(character: string) {
  return EMOJI_BY_CHARACTER.get(character);
}

let searchTexts: string[] | null = null;

/** Whole words come first, so "cat" is not buried under "delicate". */
export function searchEmoji(query: string): Emoji[] {
  const wanted = toSearchText(query);
  if (!wanted) {
    return [];
  }
  searchTexts ??= ALL_EMOJI.map(
    ({ keywords }) => ` ${toSearchText(keywords)} `,
  );

  const exact: Emoji[] = [];
  const partial: Emoji[] = [];
  searchTexts.forEach((text, index) => {
    if (text.includes(` ${wanted} `)) {
      exact.push(ALL_EMOJI[index]);
    } else if (text.includes(wanted)) {
      partial.push(ALL_EMOJI[index]);
    }
  });
  return [...exact, ...partial];
}

export function getStickerUrl(stickerId: string, size: "still" | "animated") {
  const file = size === "still" ? "128.png" : "512.webp";
  return `https://fonts.gstatic.com/s/e/notoemoji/latest/${stickerId}/${file}`;
}

const MAX_JUMBO_LENGTH = 11;

/** A message of a few emoji and nothing else is shown large. */
export function isJumboEmoji(text: string) {
  const trimmed = text.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= MAX_JUMBO_LENGTH &&
    /\p{Extended_Pictographic}/u.test(trimmed) &&
    /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\s]+$/u.test(
      trimmed,
    )
  );
}
