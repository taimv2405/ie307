// Usage: node build-nouns.mjs <jmdict-eng-*.json>
import { readFileSync, writeFileSync } from "node:fs";
import { brotliCompressSync, constants } from "node:zlib";

const { words } = JSON.parse(readFileSync(process.argv[2], "utf8"));

const KANA = /^[ぁ-ゖァ-ヺー]{2,14}$/;
const SKIPPED = ["vulg", "X", "derog", "arch", "obs", "rare", "sens"];
const UNUSUAL_SPELLINGS = ["sK", "oK", "iK", "rK"];
const MAX_SPELLINGS = 8;
const MAX_MEANING_LENGTH = 40;

const toHiragana = (kana) =>
  kana.replace(/[ァ-ヶ]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0x60),
  );

const nouns = [];
for (const { kana, kanji, sense } of words) {
  const noun = sense.find(
    ({ partOfSpeech, misc }) =>
      partOfSpeech.includes("n") && !misc.some((tag) => SKIPPED.includes(tag)),
  );
  const meaning = noun?.gloss[0]?.text
    .replace(/\s*\(.*?\)/g, "")
    .trim()
    .slice(0, MAX_MEANING_LENGTH);
  if (!meaning) continue;

  for (const { text, common, appliesToKanji, tags } of kana) {
    if (!KANA.test(text) || tags.includes("ok") || tags.includes("sk")) {
      continue;
    }
    const spellings = kanji
      .filter(
        (item) =>
          (appliesToKanji.includes("*") ||
            appliesToKanji.includes(item.text)) &&
          !item.tags.some((tag) => UNUSUAL_SPELLINGS.includes(tag)) &&
          !/[,\t]/.test(item.text),
      )
      .map((item) => item.text)
      .slice(0, MAX_SPELLINGS);
    const usuallyKana = noun.misc.includes("uk") || spellings.length === 0;
    nouns.push({
      key: toHiragana(text),
      reading: text,
      word: usuallyKana ? text : spellings[0],
      common,
      meaning,
      spellings,
    });
  }
}

// The best known word of a reading comes first.
nouns.sort((a, b) =>
  a.key === b.key
    ? Number(b.common) - Number(a.common)
    : a.key < b.key
      ? -1
      : 1,
);
const text = nouns
  .map(({ key, reading, word, common, meaning, spellings }) =>
    [
      key,
      reading === key ? "" : reading,
      word,
      common ? 1 : "",
      meaning,
      `,${spellings.join(",")},`,
    ].join("\t"),
  )
  .join("\n");

writeFileSync(
  new URL("nouns.txt.br", import.meta.url),
  brotliCompressSync(`\n${text}\n`, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: 11,
      [constants.BROTLI_PARAM_LGWIN]: 24,
    },
  }),
);
console.log(`${nouns.length} nouns`);
