import {
  MARY_PLACES,
  type MaryPlaceId,
  type RubyPart,
  toReading,
  toWord,
} from "./mary-places.js";
import { toHiragana } from "./games.js";

export const MARY_HAUNTINGS = ["ghost", "cat"] as const;
export type MaryHaunting = (typeof MARY_HAUNTINGS)[number];

export type MaryLine = {
  parts: readonly RubyPart[];
  text: string;
  reading: string;
  romaji: string;
};

type LineFrame = {
  before: readonly RubyPart[];
  after: readonly RubyPart[];
  romaji: (place: string) => string;
};

const FRAMES: Record<MaryHaunting, LineFrame> = {
  ghost: {
    before: [
      { text: "もしもし、" },
      { text: "私", ruby: "わたし" },
      { text: "メリー。" },
      { text: "今", ruby: "いま" },
      { text: "、" },
    ],
    after: [{ text: "にいるの。" }],
    romaji: (place) => `Moshi moshi, watashi Merī. Ima, ${place} ni iru no.`,
  },
  cat: {
    before: [
      { text: "もしもし、タマだよ。" },
      { text: "今", ruby: "いま" },
      { text: "、" },
    ],
    after: [{ text: "にいるにゃ。" }],
    romaji: (place) => `Moshi moshi, Tama da yo. Ima, ${place} ni iru nya.`,
  },
};

const BEHIND = {
  ghost: {
    parts: [{ text: "あなたの" }, { text: "後", ruby: "うし" }, { text: "ろ" }],
    romaji: "anata no ushiro",
  },
  cat: {
    parts: [{ text: "後", ruby: "うし" }, { text: "ろ" }],
    romaji: "ushiro",
  },
} as const;

function buildLine(
  haunting: MaryHaunting,
  place: { parts: readonly RubyPart[]; romaji: string },
): MaryLine {
  const frame = FRAMES[haunting];
  const parts = [...frame.before, ...place.parts, ...frame.after];
  return {
    parts,
    text: toWord(parts),
    reading: toReading(parts),
    romaji: frame.romaji(place.romaji),
  };
}

export function getMaryLine(
  haunting: MaryHaunting,
  placeId: MaryPlaceId,
): MaryLine {
  return buildLine(haunting, MARY_PLACES[placeId]);
}

export function getBehindLine(haunting: MaryHaunting): MaryLine {
  return buildLine(haunting, BEHIND[haunting]);
}

export type WhisperVerdict = "fits" | "notWhole" | "noPlace";

const MAX_MISSING = 1;

function toPlainSound(text: string): string {
  return toHiragana(text.normalize("NFKC").toLowerCase()).replace(
    /[\s\p{P}\p{S}ー]/gu,
    "",
  );
}

function oneOf(texts: readonly string[]): string {
  return [...new Set(texts.map(toPlainSound))]
    .sort((a, b) => b.length - a.length)
    .join("|");
}

const HELLO = oneOf([
  "もしもし",
  "もしもしもしもし",
  "もしも",
  "もし",
  "申し申し",
]);
const NOW = oneOf(["今", "いま", "居間"]);
const BE = oneOf(["いる", "居る", "要る", "入る"]);

const SPEAKERS: Record<MaryHaunting, { name: string; end: string }> = {
  ghost: {
    name: `(?<self>${oneOf(["私", "わたし", "あたし", "わたくし", "渡し"])})?は?(?:(?<name>${oneOf(
      ["メリー", "メアリー", "メリイ", "メリィ", "mary", "merry", "marie"],
    )})(?:さん)?(?:です|だよ|よ)?)?`,
    end: oneOf(["の", "のよ", "のね", "ん", "よ"]),
  },
  cat: {
    name: `(?:(?<name>${oneOf(["タマ", "玉", "球", "珠", "弾", "tama"])})(?:ちゃん)?(?:だよ|です|だ|よ|だにゃ)?)?`,
    end: oneOf([
      "にゃ",
      "にゃあ",
      "にゃん",
      "にゃー",
      "にゃぁ",
      "にや",
      "んや",
      "な",
      "なあ",
      "ね",
      "よ",
      "の",
    ]),
  },
};

function toPattern(haunting: MaryHaunting, placeId: MaryPlaceId): RegExp {
  const { name, end } = SPEAKERS[haunting];
  const place = oneOf(MARY_PLACES[placeId].heard);
  return new RegExp(
    `^(?:${HELLO})?${name}(?:(?<now>${NOW})は?)?(?:${place})(?<at>に)?(?:${BE})(?:${end})?$`,
    "u",
  );
}

export function judgeWhisper(
  heard: readonly string[],
  placeId: MaryPlaceId,
  haunting: MaryHaunting,
): WhisperVerdict {
  const sounds = heard.map(toPlainSound);
  const pattern = toPattern(haunting, placeId);
  const fits = sounds.some((sound) => {
    const groups = pattern.exec(sound)?.groups;
    if (!groups) return false;
    const needed =
      haunting === "ghost"
        ? [groups.self, groups.name, groups.now, groups.at]
        : [groups.name, groups.now, groups.at];
    return needed.filter((part) => !part).length <= MAX_MISSING;
  });
  if (fits) return "fits";
  const places = MARY_PLACES[placeId].heard.map(toPlainSound);
  return sounds.some((sound) => places.some((place) => sound.includes(place)))
    ? "notWhole"
    : "noPlace";
}
