// Usage: node build-words.mjs <jmdict-eng-*.json> <folder with n1.csv to n5.csv>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";

const [, , jmdictFile, jlptFolder] = process.argv;
const { words } = JSON.parse(readFileSync(jmdictFile, "utf8"));

/** Nobody chats with these, and they get in the way of everyday words. */
const OLD = ["arch", "obs", "rare"];
const NAMES = ["organization", "company", "product", "work", "ship", "ev"];
/** Always means "today" and a particle in a chat. */
const MISLEADING_FORMS = ["今日は"];
/** そう and です mean something else after a verb. */
const LEFT_OUT = ["そうです"];
const RARE_FORMS = ["sK", "oK", "iK", "rK", "sk", "ok", "ik", "rk"];
/** Longer ones are proverbs and names of offices. */
const MAX_SPELLING_LENGTH = 12;
const MAX_GLOSS_LENGTH = 50;

const toHiragana = (text) =>
  text.replace(/[ァ-ヶ]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0x60),
  );
const clean = (text) => text.replace(/[\t\n|;]/g, " ").trim();

const entries = [];
for (const { kanji: allKanji, kana, sense } of words) {
  const kanji = allKanji.filter(({ text }) => !MISLEADING_FORMS.includes(text));
  const isCommon = [...kanji, ...kana].some(({ common }) => common);
  const senses = sense.filter(
    ({ misc }) =>
      !misc.some(
        (tag) => OLD.includes(tag) || (!isCommon && NAMES.includes(tag)),
      ),
  );
  if (senses.length === 0 || LEFT_OUT.includes(kana[0].text)) continue;

  const usualKanji = kanji.filter(
    ({ tags }) => !tags.some((tag) => RARE_FORMS.includes(tag)),
  );
  const usualKana = kana.filter(
    ({ tags }) => !tags.some((tag) => RARE_FORMS.includes(tag)),
  );
  const mainKana =
    usualKana.find(({ common }) => common) ?? usualKana[0] ?? kana[0];
  const mainKanji = usualKanji.find(({ common }) => common) ?? usualKanji[0];
  const isUsuallyKana = !mainKanji || senses[0].misc.includes("uk");
  const spelling = isUsuallyKana ? mainKana.text : mainKanji.text;
  if (spelling.length > MAX_SPELLING_LENGTH) continue;
  const maxMeanings = isCommon ? 3 : 2;

  // A word whose first sense has no part of speech takes the one before it.
  let partsOfSpeech = [];
  const meanings = [];
  for (const { partOfSpeech, gloss } of senses) {
    partsOfSpeech = partOfSpeech.length > 0 ? partOfSpeech : partsOfSpeech;
    const glosses = gloss
      .filter(({ type }) => type !== "explanation" || gloss.length === 1)
      .slice(0, maxMeanings)
      .map(({ text }) => clean(text).slice(0, MAX_GLOSS_LENGTH));
    if (glosses.length === 0) continue;
    meanings.push({ partsOfSpeech, glosses });
  }
  if (meanings.length === 0) continue;

  entries.push({
    spelling,
    reading: mainKana.text,
    isCommon,
    isUsuallyKana,
    level: "",
    vietnamese: "",
    partsOfSpeech: [...new Set(senses.flatMap((item) => item.partOfSpeech))],
    meanings: meanings.slice(0, maxMeanings),
    usual: new Set([
      ...usualKanji.map(({ text }) => text),
      ...usualKana.map(({ text }) => toHiragana(text)),
    ]),
    rare: new Set([
      ...kanji
        .filter(({ tags }) => tags.some((tag) => RARE_FORMS.includes(tag)))
        .map(({ text }) => text),
      ...kana
        .filter(({ tags }) => tags.some((tag) => RARE_FORMS.includes(tag)))
        .map(({ text }) => toHiragana(text)),
    ]),
  });
}

const bySpelling = new Map();
for (const entry of entries) {
  for (const key of new Set([...entry.usual, ...entry.rare])) {
    const group = bySpelling.get(key);
    if (group) group.push(entry);
    else bySpelling.set(key, [entry]);
  }
}

const getWords = (text) => new Set(text.toLowerCase().match(/[a-z]{3,}/g));

/** The entry that a list means by a word, picked by its English if needed. */
function findEntry(word, reading, english = "") {
  const kana = toHiragana(reading);
  const wanted = getWords(english);
  const candidates = (bySpelling.get(word) ?? bySpelling.get(toHiragana(word)))
    ?.filter(({ usual, rare }) => usual.has(kana) || rare.has(kana))
    .map((entry, order) => {
      const glosses = getWords(
        entry.meanings.flatMap((item) => item.glosses).join(" "),
      );
      const shared = [...wanted].filter((item) => glosses.has(item)).length;
      const isExact = entry.spelling === word || entry.reading === word;
      return {
        entry,
        score:
          shared * 4 +
          Number(entry.isCommon) * 3 +
          Number(isExact) * 2 +
          Number(entry.isUsuallyKana && toHiragana(word) === kana) * 2 -
          order * 0.1,
      };
    })
    .sort((a, b) => b.score - a.score);
  return candidates?.[0]?.entry;
}

function readCsv(text) {
  const rows = [[]];
  let field = "";
  let isQuoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (isQuoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') field += text[(i += 1)];
      else isQuoted = false;
    } else if (char === '"') isQuoted = true;
    else if (char === "," || char === "\n") {
      rows.at(-1).push(field.replace(/\r$/, ""));
      field = "";
      if (char === "\n") rows.push([]);
    } else field += char;
  }
  return rows.filter((row) => row.length > 2);
}

/** "けんかする", "運動 (うんどうする)" and "～区" as they are in JMdict. */
function toWord(word, reading) {
  const first = (text) =>
    text
      .replace(/[～〜~\s]/g, "")
      .split(/[・;/、,（(]/)[0]
      .trim();
  let [spelling, kana] = [first(word), first(reading)];
  if (/^.{2,}する$/.test(kana)) {
    kana = kana.slice(0, -2);
    spelling = spelling.replace(/する$/, "");
  }
  return [spelling, kana];
}

const englishByWord = new Map();
// From N1 to N5, so that the easiest list a word is on wins.
for (const level of [1, 2, 3, 4, 5]) {
  const rows = readCsv(readFileSync(join(jlptFolder, `n${level}.csv`), "utf8"));
  let missing = 0;
  for (const [rawWord, rawReading, english] of rows.slice(1)) {
    const [word, reading] = toWord(rawWord, rawReading);
    if (!word || !reading) continue;
    englishByWord.set(`${word}\t${reading}`, english);
    const entry = findEntry(word, reading, english);
    if (entry) entry.level = String(level);
    else missing += 1;
  }
  console.log(`N${level}: ${rows.length - 1} words, ${missing} not found`);
}

const vietnamese = readFileSync(
  new URL("meanings-vi.tsv", import.meta.url),
  "utf8",
)
  .split("\n")
  .filter((line) => line && !line.startsWith("#"));
let translated = 0;
for (const line of vietnamese) {
  const [word, reading, meaning, english] = line.split("\t");
  const entry =
    // The English tells apart words that are written and read the same.
    findEntry(
      word,
      reading,
      english ?? englishByWord.get(`${word}\t${reading}`),
    ) ??
    (english && addEntry(word, reading, english));
  if (entry) {
    if (!entry.vietnamese) translated += 1;
    entry.vietnamese = meaning;
  } else {
    console.log("Not in JMdict:", word, reading, meaning);
  }
}

const surnames = readFileSync(new URL("surnames.txt", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => line && !line.startsWith("#"));
for (const line of surnames) {
  const [name, reading, latin] = line.split(" ");
  // Everybody knows the place 福島, but nobody the rice field 本田.
  const isKnownWord = entries.some(
    ({ spelling, level, vietnamese }) =>
      spelling === name && (level || vietnamese),
  );
  if (isKnownWord) {
    console.log("Already a known word:", name, reading);
    continue;
  }
  const entry = addEntry(name, reading, `${latin} (surname)`, "surname");
  entry.vietnamese = `họ ${latin}`;
  // Not by its kana: ほんだ is far more often 本だ than 本田.
  entry.usual = new Set([name]);
}

/** でした and other forms that JMdict has no entry for. */
function addEntry(spelling, reading, english, partOfSpeech = "exp") {
  const entry = {
    spelling,
    reading,
    isCommon: true,
    isUsuallyKana: spelling === reading,
    level: "",
    partsOfSpeech: [partOfSpeech],
    meanings: [{ partsOfSpeech: [partOfSpeech], glosses: [english] }],
    usual: new Set([spelling, toHiragana(reading)]),
    rare: new Set(),
  };
  entries.push(entry);
  return entry;
}

const lines = entries.map((entry) =>
  [
    entry.spelling,
    entry.reading === entry.spelling ? "" : entry.reading,
    (entry.isCommon ? "c" : "") + (entry.isUsuallyKana ? "k" : ""),
    entry.level,
    entry.partsOfSpeech.join(","),
    entry.meanings
      .map(
        ({ partsOfSpeech, glosses }) =>
          `${partsOfSpeech.join(",")}:${glosses.join(";")}`,
      )
      .join("|"),
    entry.vietnamese,
  ].join("\t"),
);

const index = new Map();
entries.forEach((entry, number) => {
  const add = (key, mark) => {
    const numbers = index.get(key) ?? [];
    numbers.push(number.toString(36) + mark);
    index.set(key, numbers);
  };
  for (const key of entry.usual) add(key, "");
  for (const key of entry.rare) if (!entry.usual.has(key)) add(key, "!");
});
const keys = [...index]
  .map(([key, numbers]) => ({ bytes: Buffer.from(key), key, numbers }))
  .sort((a, b) => Buffer.compare(a.bytes, b.bytes));

const text = [
  keys.length,
  ...keys.map(({ key, numbers }) => `${key}\t${numbers.join(",")}`),
  ...lines,
  "",
].join("\n");
const file = brotliCompressSync(text, {
  params: {
    [constants.BROTLI_PARAM_QUALITY]: 11,
    [constants.BROTLI_PARAM_LGWIN]: 24,
  },
});
writeFileSync(new URL("words.txt.br", import.meta.url), file);
console.log(
  `${entries.length} words, ${keys.length} spellings, ${translated} in Vietnamese,`,
  `${(Buffer.byteLength(text) / 1e6).toFixed(1)} MB, ${(file.length / 1e6).toFixed(1)} MB packed`,
);
