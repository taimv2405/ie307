import type { WordKind } from "@ie307/contracts";

/** The first match wins, so vs-i has to come before vs. */
const KINDS: [code: RegExp, kind: WordKind][] = [
  [/^(vs-i|vs-s|vs-c|vk|vz|v1|v2|v4|v5|vn|vr|v-unspec)/, "verb"],
  [/^vs$/, "suruNoun"],
  [/^vt$/, "transitive"],
  [/^vi$/, "intransitive"],
  [/^adj-ix?$/, "iAdjective"],
  [/^adj-(na|nari|t)$/, "naAdjective"],
  [/^adj-(pn|f)$/, "beforeNoun"],
  [/^adv/, "adverb"],
  [/^pn$/, "pronoun"],
  [/^prt$/, "particle"],
  [/^conj$/, "conjunction"],
  [/^int$/, "interjection"],
  [/^exp$/, "expression"],
  [/^(aux|cop)/, "auxiliary"],
  [/^num$/, "number"],
  [/^ctr$/, "counter"],
  [/^(pref|n-pref)$/, "prefix"],
  [/^(suf|n-suf)$/, "suffix"],
  [/^n$/, "noun"],
];

/** Turns the codes of JMdict into the few that learners know. */
export function getWordKinds(codes: readonly string[]): WordKind[] {
  const kinds = codes.flatMap(
    (code) => KINDS.find(([pattern]) => pattern.test(code))?.[1] ?? [],
  );
  const unique = [...new Set(kinds)];
  // 勉強 is both, and "goes with する" already says that it is a noun.
  return unique.includes("suruNoun")
    ? unique.filter((kind) => kind !== "noun")
    : unique;
}
