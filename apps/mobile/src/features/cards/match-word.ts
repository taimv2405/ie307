import { toRomaji } from "wanakana";

import type { LearningCard } from "@/lib/learning/types";
import { toSearchText } from "@/lib/search-text";

/** ネコ, ねこ and "neko" sound the same, and so do コーヒー and "kohi". */
function toSound(text: string) {
  return toRomaji(text.normalize("NFC"))
    .toLowerCase()
    .replace(/[\s'-]/g, "")
    .replace(/ou/g, "o")
    .replace(/([aiueo])\1+/g, "$1");
}

/** Finds words by kanji, kana, romaji or meaning, with or without accents. */
export function createWordMatcher(query: string) {
  const text = toSearchText(query);
  const sound = toSound(query);
  const isKana = /[ぁ-ヿ]/.test(query);

  function hasSound(value: string) {
    // A meaning typed without accents, like "an", is part of many readings.
    return isKana
      ? toSound(value).includes(sound)
      : sound.length > 1 && toSound(value).startsWith(sound);
  }

  return ({ headword, pronunciation, translation }: LearningCard) =>
    [headword, translation].some((value) =>
      toSearchText(value).includes(text),
    ) || hasSound(pronunciation ?? headword);
}
