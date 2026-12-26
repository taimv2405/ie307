import { MAX_KANA_NAME } from "@ie307/contracts";
import { isKana, toKatakana } from "wanakana";

/** Family names have settled spellings that the rules below would miss. */
const KNOWN: Readonly<Record<string, string>> = {
  nguyễn: "グエン",
  trần: "チャン",
  lê: "レ",
  võ: "ヴォー",
  vũ: "ヴー",
  bùi: "ブイ",
  đỗ: "ドー",
  hồ: "ホー",
  ngô: "ゴー",
  lý: "リー",
  thị: "ティ",
};

/** Each row reads a, i, u, e, o. Longer spellings come first. */
const ONSETS: readonly (readonly [string, readonly string[]])[] = [
  ["ngh", ["ガ", "ギ", "グ", "ゲ", "ゴ"]],
  ["ng", ["ガ", "ギ", "グ", "ゲ", "ゴ"]],
  ["nh", ["ニャ", "ニ", "ニュ", "ニェ", "ニョ"]],
  ["ch", ["チャ", "チ", "チュ", "チェ", "チョ"]],
  ["tr", ["チャ", "チ", "チュ", "チェ", "チョ"]],
  ["th", ["タ", "ティ", "トゥ", "テ", "ト"]],
  ["ph", ["ファ", "フィ", "フ", "フェ", "フォ"]],
  ["kh", ["カ", "キ", "ク", "ケ", "コ"]],
  ["gh", ["ガ", "ギ", "グ", "ゲ", "ゴ"]],
  ["gi", ["ザ", "ジ", "ズ", "ゼ", "ゾ"]],
  ["qu", ["クア", "クイ", "ク", "クエ", "クオ"]],
  ["b", ["バ", "ビ", "ブ", "ベ", "ボ"]],
  ["c", ["カ", "キ", "ク", "ケ", "コ"]],
  ["d", ["ザ", "ジ", "ズ", "ゼ", "ゾ"]],
  ["đ", ["ダ", "ディ", "ドゥ", "デ", "ド"]],
  ["g", ["ガ", "ギ", "グ", "ゲ", "ゴ"]],
  ["h", ["ハ", "ヒ", "フ", "ヘ", "ホ"]],
  ["k", ["カ", "キ", "ク", "ケ", "コ"]],
  ["l", ["ラ", "リ", "ル", "レ", "ロ"]],
  ["m", ["マ", "ミ", "ム", "メ", "モ"]],
  ["n", ["ナ", "ニ", "ヌ", "ネ", "ノ"]],
  ["p", ["パ", "ピ", "プ", "ペ", "ポ"]],
  ["r", ["ラ", "リ", "ル", "レ", "ロ"]],
  ["s", ["サ", "シ", "ス", "セ", "ソ"]],
  ["t", ["タ", "ティ", "トゥ", "テ", "ト"]],
  ["v", ["ヴァ", "ヴィ", "ヴ", "ヴェ", "ヴォ"]],
  ["x", ["サ", "シ", "ス", "セ", "ソ"]],
  ["", ["ア", "イ", "ウ", "エ", "オ"]],
];
const VOWELS = "aiueo";
const LONE_VOWELS = ["ア", "イ", "ウ", "エ", "オ"];

const CODAS: Readonly<Record<string, string>> = {
  "": "",
  n: "ン",
  ng: "ン",
  nh: "ン",
  m: "ム",
  p: "ップ",
  t: "ット",
  c: "ック",
  ch: "ック",
};

/** Consonants that no vowel follows, as in "Smith" or "Check". */
const LONE_CONSONANTS: readonly (readonly [RegExp, string])[] = [
  [/sh/g, "シュ"],
  [/ch/g, "チ"],
  [/th/g, "ス"],
  [/ph/g, "フ"],
  [/x/g, "クス"],
  [/h/g, ""],
  [/b/g, "ブ"],
  [/[ckq]/g, "ク"],
  [/d/g, "ド"],
  [/f/g, "フ"],
  [/g/g, "グ"],
  [/j/g, "ジ"],
  [/r/g, "ル"],
  [/m/g, "ム"],
  [/n/g, "ン"],
  [/p/g, "プ"],
  [/s/g, "ス"],
  [/t/g, "ト"],
  [/v/g, "ヴ"],
  [/w/g, "ウ"],
  [/y/g, "イ"],
  [/z/g, "ズ"],
];

/** "ầ" is an "a" here: Japanese has five vowels and no tones. */
function simplify(syllable: string) {
  return syllable
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/y/g, "i");
}

/** Null for what is not a Vietnamese syllable. */
function readSyllable(syllable: string): string | null {
  const known = KNOWN[syllable];
  if (known) return known;

  // "Đ" is a letter of its own, so taking the marks off leaves it alone.
  const plain = simplify(syllable);
  for (const [onset, row] of ONSETS) {
    if (!plain.startsWith(onset)) continue;
    // The "i" of "gi" is also the vowel when nothing else follows it.
    const rest = plain.slice(onset.length);
    const rime = onset === "gi" && !/^[aiueo]/.test(rest) ? `i${rest}` : rest;
    const match = /^([aiueo]{1,3})(ng|nh|ch|[nmptc])?$/.exec(rime);
    if (!match) continue;

    const coda = match[2] ?? "";
    // Before these, "a" and "ê" glide into an "i".
    const glides = (coda === "nh" || coda === "ch") && !match[1].endsWith("i");
    const vowels = [...match[1], ...(glides ? ["i"] : [])];
    const kana = vowels.map((vowel, index) =>
      (index === 0 ? row : LONE_VOWELS).at(VOWELS.indexOf(vowel)),
    );
    // An open syllable with a single vowel is drawn out.
    const end = coda === "" && vowels.length === 1 ? "ー" : CODAS[coda];
    return `${kana.join("")}${end}`;
  }
  return null;
}

function readWord(word: string): string {
  if (isKana(word)) return toKatakana(word);
  const lower = word.normalize("NFC").toLowerCase();
  const kana =
    readSyllable(lower) ??
    LONE_CONSONANTS.reduce(
      (text, [letters, sign]) => text.replace(letters, sign),
      toKatakana(
        simplify(lower)
          .replaceAll("đ", "d")
          .replaceAll("ck", "k")
          // "la" would become the small ァ.
          .replaceAll("l", "r")
          .replace(/([b-df-hj-np-tv-z])\1/g, "$1"),
      ),
    );
  // Whatever is left has no kana.
  return kana.replace(/[^\u30a1-\u30fa\u30fc]/g, "");
}

/** The learner's name as a Japanese reader would say it, or "" if unknown. */
export function toKatakanaName(name: string): string {
  // "Sora Takahashi (ソラ)" already says how it is read.
  const reading = /[(（]([\u3041-\u30fc]+)[)）]/.exec(name)?.[1];
  if (reading) return toKatakana(reading).slice(0, MAX_KANA_NAME);

  const words = name
    .split(/[\s.,()（）-]+/)
    .map(readWord)
    .filter(Boolean);
  // The given name comes last, so that is what stays of a long one.
  while (words.length > 1 && words.join("・").length > MAX_KANA_NAME) {
    words.shift();
  }
  return words.join("・").slice(0, MAX_KANA_NAME);
}
