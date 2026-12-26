import type { WordForm } from "@ie307/contracts";

/** Groups of words that change in the same way. */
export type WordClass = "v1" | "v5" | "vs" | "vk" | "aru" | "adj";
/** Parts of a word that something else has to follow, or can. */
type Stem = "i" | "a1" | "a5" | "e" | "te" | "ta" | "masu";
type Kind = WordClass | Stem;

export type Deinflection = {
  /** What the word looks like in a dictionary, if it is one. */
  text: string;
  wordClass: WordClass | null;
  /** From the inside out: 食べました is polite, then past. */
  forms: WordForm[];
};

type Rule = {
  ending: string;
  replacement: string;
  /** Null when nothing can follow. */
  from: Kind | null;
  to: Kind;
  forms: WordForm[];
};

const WORD_CLASSES: Kind[] = ["v1", "v5", "vs", "vk", "aru", "adj"];
/** A text can stop at these, and it is a form of its own when it does. */
const FINAL_STEMS: Partial<Record<Kind, WordForm>> = {
  te: "te",
  ta: "past",
  i: "stem",
};
const MAX_STEPS = 7;

const rules: Rule[] = [];

function add(
  ending: string,
  replacement: string,
  from: Kind | null,
  to: Kind | Kind[],
  ...forms: WordForm[]
) {
  for (const kind of [to].flat()) {
    rules.push({ ending, replacement, from, to: kind, forms });
  }
}

const GODAN = [
  ["う", "わ", "い", "え", "お", "って", "った"],
  ["く", "か", "き", "け", "こ", "いて", "いた"],
  ["ぐ", "が", "ぎ", "げ", "ご", "いで", "いだ"],
  ["す", "さ", "し", "せ", "そ", "して", "した"],
  ["つ", "た", "ち", "て", "と", "って", "った"],
  ["ぬ", "な", "に", "ね", "の", "んで", "んだ"],
  ["ぶ", "ば", "び", "べ", "ぼ", "んで", "んだ"],
  ["む", "ま", "み", "め", "も", "んで", "んだ"],
  ["る", "ら", "り", "れ", "ろ", "って", "った"],
];
for (const [u, a, i, e, o, te, ta] of GODAN) {
  add(a, u, "a5", "v5");
  add(i, u, "i", "v5");
  add(e, u, "e", "v5");
  add(te, u, "te", "v5");
  add(ta, u, "ta", "v5");
  add(`${o}う`, u, null, "v5", "volitional");
  add(e, u, null, "v5", "imperative");
  add(`${e}る`, u, "v1", "v5", "potential");
}
for (const go of ["行", "い"]) {
  add(`${go}って`, `${go}く`, "te", "v5");
  add(`${go}った`, `${go}く`, "ta", "v5");
}
add("い", "る", "i", "aru");

add("", "る", "a1", "v1");
add("", "る", "i", "v1");
add("れ", "る", "e", "v1");
add("て", "る", "te", "v1");
add("た", "る", "ta", "v1");
add("よう", "る", null, "v1", "volitional");
add("ろ", "る", null, "v1", "imperative");
add("れる", "る", "v1", "v1", "potential");

add("し", "する", "a1", "vs");
add("せ", "する", "a1", "vs");
add("される", "する", "v1", "vs", "passive");
add("させる", "する", "v1", "vs", "causative");
add("し", "する", "i", "vs");
add("すれ", "する", "e", "vs");
add("して", "する", "te", "vs");
add("した", "する", "ta", "vs");
add("しよう", "する", null, "vs", "volitional");
add("しろ", "する", null, "vs", "imperative");

const KURU = [
  ["来る", "来", "来", "来れ", "来て", "来た", "来よう", "来い"],
  ["くる", "こ", "き", "くれ", "きて", "きた", "こよう", "こい"],
];
for (const [kuru, a, i, e, te, ta, volitional, imperative] of KURU) {
  add(a, kuru, "a1", "vk");
  add(i, kuru, "i", "vk");
  add(e, kuru, "e", "vk");
  add(te, kuru, "te", "vk");
  add(ta, kuru, "ta", "vk");
  add(volitional, kuru, null, "vk", "volitional");
  add(imperative, kuru, null, "vk", "imperative");
}

add("ます", "", "masu", "i", "polite");
add("ました", "ます", null, "masu", "past");
add("ません", "ます", null, "masu", "negative");
add("ませんでした", "ます", null, "masu", "past", "negative");
add("ましょう", "ます", null, "masu", "volitional");
add("まして", "ます", null, "masu", "te");
add("ましたら", "ます", null, "masu", "conditional");

add("たい", "", "adj", "i", "want");
add("たがる", "", "v5", "i", "want");
add("やすい", "", "adj", "i", "easy");
add("にくい", "", "adj", "i", "hard");
add("づらい", "", "adj", "i", "hard");
add("すぎる", "", "v1", "i", "tooMuch");
add("過ぎる", "", "v1", "i", "tooMuch");
add("そう", "", null, "i", "seems");
add("ながら", "", null, "i", "while");
add("なさい", "", null, "i", "imperative");
add("方", "", null, "i", "wayTo");
add("かた", "", null, "i", "wayTo");

add("ない", "", "adj", ["a1", "a5"], "negative");
add("ないで", "", null, ["a1", "a5"], "te", "negative");
for (const must of [
  "なきゃ",
  "なくちゃ",
  "なければならない",
  "なければなりません",
  "なければいけない",
  "なければいけません",
  "なきゃならない",
  "なきゃいけない",
  "なくちゃいけない",
  "なくてはならない",
  "なくてはなりません",
  "なくてはいけない",
  "なくてはいけません",
  "ないといけない",
  "ないといけません",
]) {
  add(must, "", null, ["a1", "a5"], "must");
}
add("ず", "", null, ["a1", "a5"], "negative");
add("ずに", "", null, ["a1", "a5"], "negative");
add("ん", "", null, "a5", "negative");
add("られる", "", "v1", "a1", "potentialOrPassive");
add("れる", "", "v1", "a5", "passive");
add("させる", "", "v1", "a1", "causative");
add("せる", "", "v1", "a5", "causative");
add("される", "", "v1", "a5", "passive", "causative");
add("ば", "", null, "e", "conditional");

for (const te of ["て", "で"]) {
  add(`${te}いる`, te, "v1", "te", "progressive");
  add(`${te}る`, te, "v1", "te", "progressive");
  add(`${te}おく`, te, "v5", "te", "prepare");
  add(`${te}しまう`, te, "v5", "te", "completely");
  add(`${te}みる`, te, "v1", "te", "try");
}
add("とく", "て", "v5", "te", "prepare");
add("どく", "で", "v5", "te", "prepare");
add("ちゃう", "て", "v5", "te", "completely");
add("じゃう", "で", "v5", "te", "completely");

add("たら", "た", null, "ta", "conditional");
add("だら", "だ", null, "ta", "conditional");
add("たり", "た", null, "ta", "suchAs");
add("だり", "だ", null, "ta", "suchAs");

add("かった", "い", null, "adj", "past");
add("かったら", "い", null, "adj", "conditional");
add("かったり", "い", null, "adj", "suchAs");
add("くない", "い", "adj", "adj", "negative");
add("く", "い", null, "adj", "adverb");
add("くて", "い", null, "adj", "te");
add("ければ", "い", null, "adj", "conditional");
add("そう", "い", null, "adj", "seems");
add("すぎる", "い", "v1", "adj", "tooMuch");
add("さ", "い", null, "adj", "noun");

const rulesByLastKana = new Map<string, Rule[]>();
for (const rule of rules) {
  const last = rule.ending.at(-1) ?? "";
  const group = rulesByLastKana.get(last);
  if (group) group.push(rule);
  else rulesByLastKana.set(last, [rule]);
}

const isWordClass = (kind: Kind): kind is WordClass =>
  WORD_CLASSES.includes(kind);

/** Every dictionary form that a text could come from, itself included. */
export function deinflect(text: string): Deinflection[] {
  const found: Deinflection[] = [{ text, wordClass: null, forms: [] }];
  const waiting: { text: string; kind: Kind | null; forms: WordForm[] }[] = [
    { text, kind: null, forms: [] },
  ];
  const seen = new Set<string>();

  for (const state of waiting) {
    if (state.forms.length >= MAX_STEPS) continue;
    for (const rule of [
      ...(rulesByLastKana.get(state.text.at(-1) ?? "") ?? []),
      ...(rulesByLastKana.get("") ?? []),
    ]) {
      const { ending, replacement, from, to, forms } = rule;
      const finalForm = from ? FINAL_STEMS[from] : undefined;
      const fits =
        state.kind === null
          ? from === null || isWordClass(from) || from === "masu" || finalForm
          : from === state.kind;
      if (!fits || !state.text.endsWith(ending)) continue;

      const next = {
        text:
          state.text.slice(0, state.text.length - ending.length) + replacement,
        kind: to,
        forms: [
          ...forms,
          ...(state.kind === null && finalForm ? [finalForm] : []),
        ].reduce<WordForm[]>((all, form) => [form, ...all], state.forms),
      };
      const key = `${next.text} ${to} ${next.forms.join()}`;
      if (next.text.length === 0 || seen.has(key)) continue;
      seen.add(key);
      waiting.push(next);
      if (isWordClass(to)) {
        found.push({ text: next.text, wordClass: to, forms: next.forms });
      }
    }
  }
  return found;
}
