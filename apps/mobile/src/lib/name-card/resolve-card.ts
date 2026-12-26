import {
  type CardPaper,
  DEFAULT_NAME_CARD,
  type NameCard,
  type ProfileLook,
} from "@ie307/contracts";

import { suggestSigns } from "./name-signs";
import { toKatakanaName } from "./to-katakana";

/** The learner's card, or the one everybody starts with. */
export function getNameCard(look: ProfileLook | null): NameCard {
  if (look?.card) return look.card;
  // Whoever already picked a cover keeps seeing it.
  return look?.cover
    ? { ...DEFAULT_NAME_CARD, paper: "cover", pattern: null }
    : DEFAULT_NAME_CARD;
}

/** The paper to print on: without cover art there is nothing to print. */
export function getPaper(look: ProfileLook | null): CardPaper {
  const { paper } = getNameCard(look);
  return paper === "cover" && !look?.cover ? "washi" : paper;
}

export function getKanaName(card: NameCard, name: string): string {
  return card.kana ?? toKatakanaName(name);
}

export function getSealText(card: NameCard, name: string): string {
  return (
    card.seal.text ??
    suggestSigns(name)[0] ??
    (getKanaName(card, name).split(/[・ ]/).at(-1)?.[0] || "印")
  );
}

const MAX_ONE_LINE = 7;

/** Splits a long name in two lines, only between words. */
export function toKanaLines(kana: string): string[] {
  const words = kana.split(/[・ ]+/).filter(Boolean);
  if (kana.length <= MAX_ONE_LINE || words.length < 2) return [kana];

  const separator = kana.includes("・") ? "・" : " ";
  let best: string[] = [kana];
  for (let split = 1; split < words.length; split++) {
    const lines = [
      words.slice(0, split).join(separator),
      words.slice(split).join(separator),
    ];
    if (getLongest(lines) < getLongest(best)) best = lines;
  }
  return best;
}

export function getLongest(lines: readonly string[]) {
  return Math.max(...lines.map((line) => line.length));
}
