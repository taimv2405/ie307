import { readFileSync, writeFileSync } from "node:fs";
import { brotliCompressSync, constants, gunzipSync } from "node:zlib";

const PACKS = 360;
const ATTEMPTS = 60_000;
const MIN_SUPPORT = 2;
const MIN_SHARE = 0.4;
const MIN_FINALS = 6;
const MAX_FINALS = 14;
const MAX_LOCK_USES = 8;
const MAX_FINAL_USES = 24;
const MAX_FALSE_USES = 16;
const JOYO_GRADES = 8;
const ELEMENTARY_GRADES = 6;

const SPELLINGS = {
  政: "Chính",
  仮: "Giả",
  伝: "Truyền",
  戦: "Chiến",
  県: "Huyện",
  画: "Họa",
  着: "Trước",
  縦: "Tung",
  芸: "Nghệ",
  頂: "Đỉnh",
  容: "Dung",
  両: "Lưỡng",
  住: "Trú",
  層: "Tầng",
  拝: "Bái",
  糸: "Ty",
  姫: "Cơ",
  浜: "Tân",
  払: "Phất",
  鶏: "Kê",
  熊: "Hùng",
};
const NOT_CHINESE = new Set([
  "リットル",
  "フラン",
  "リイ",
  "メエトル",
  "ダース",
]);

const read = (name) =>
  readFileSync(new URL(name, import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((line) => line.split("\t"));

const toHiragana = (kana) =>
  kana.replace(/[ァ-ヶ]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0x60),
  );

function fail(message) {
  throw new Error(message);
}

const TONES = /[\u0300\u0301\u0303\u0309\u0323]/g;
const INITIALS =
  "ngh ng nh ch tr th ph kh gi gh qu đ b c d g h k l m n p r s t v x".split(
    " ",
  );
const SAME_INITIAL = { ngh: "ng", gh: "g", k: "c" };

const toPlain = (syllable) =>
  syllable.toLowerCase().normalize("NFD").replace(TONES, "").normalize("NFC");

function splitSyllable(syllable) {
  const plain = toPlain(syllable);
  const initial = INITIALS.find((start) => plain.startsWith(start)) ?? "";
  let rime = plain.slice(initial.length);
  if (rime === "y") rime = "i";
  return [SAME_INITIAL[initial] ?? initial, rime];
}

const ROWS = {
  "": "あいうえお",
  k: "かきくけこ",
  s: "さしすせそ",
  t: "たちつてと",
  n: "なにぬねの",
  h: "はひふへほ",
  m: "まみむめも",
  r: "らりるれろ",
};
const KANA = { や: ["", "ya"], ゆ: ["", "yu"], よ: ["", "yo"], わ: ["w", "a"] };
for (const [consonant, row] of Object.entries(ROWS)) {
  Array.from(row).forEach((kana, index) => {
    KANA[kana] = [consonant, "aiueo"[index]];
  });
}
const GLIDES = { ゃ: "ya", ゅ: "yu", ょ: "yo" };
const ENDINGS = { ん: "n", く: "ku", き: "ki", つ: "tsu", ち: "chi", い: "i" };
const LONG = { a: "ā", i: "ī", u: "ū", e: "ē", o: "ō" };

const withoutVoicing = (kana) =>
  kana
    .normalize("NFD")
    .replace(/[\u3099\u309a]/g, "")
    .normalize("NFC");

function splitReading(reading) {
  const kana = withoutVoicing(reading);
  const start = KANA[kana[0]];
  if (!start) return null;
  const [consonant, vowel] = start;
  const glide = GLIDES[kana[1]];
  const ending = kana.slice(glide ? 2 : 1);
  const rime = glide ?? vowel;
  if (ending === "") return [consonant, rime];
  if (ending === "う")
    return [consonant, rime.slice(0, -1) + LONG[rime.at(-1)]];
  return ENDINGS[ending] ? [consonant, rime + ENDINGS[ending]] : null;
}

function getParts(syllable, reading) {
  const viet = splitSyllable(syllable);
  const sound = splitReading(reading);
  if (!sound) return null;
  return [
    { part: "initial", viet: viet[0], sound: sound[0] },
    { part: "rime", viet: viet[1], sound: sound[1] },
  ];
}
const toCase = ({ part, viet }) => `${part}:${viet}`;
const toKey = (law) => `${toCase(law)}>${law.sound}`;

const dictionary = new Map();
const xml = gunzipSync(readFileSync(process.argv[2])).toString("utf8");
for (const [, entry] of xml.matchAll(/<character>([\s\S]*?)<\/character>/g)) {
  const grade = Number(/<grade>(\d+)<\/grade>/.exec(entry)?.[1] ?? 99);
  if (grade > JOYO_GRADES) continue;
  const readAll = (type) =>
    [
      ...entry.matchAll(
        new RegExp(`<reading r_type="${type}"[^>]*>(.*?)</reading>`, "g"),
      ),
    ].map(([, reading]) => reading.normalize("NFC"));
  dictionary.set(/<literal>(.*?)<\/literal>/.exec(entry)[1], {
    grade,
    on: readAll("ja_on")
      .filter((reading) => !NOT_CHINESE.has(reading) && reading.length <= 4)
      .map(toHiragana),
    viet: readAll("vietnam"),
  });
}

const counts = new Map();
for (const [kanji, { on, viet }] of dictionary) {
  if (viet.length !== 1 || on.length === 0) continue;
  for (const law of getParts(SPELLINGS[kanji] ?? viet[0], on[0]) ?? []) {
    const sounds = counts.get(toCase(law)) ?? new Map();
    sounds.set(law.sound, (sounds.get(law.sound) ?? 0) + 1);
    counts.set(toCase(law), sounds);
  }
}

const splitKana = (reading) => reading.match(/.[ゃゅょ]?/g);
const spoken = new Map();
for (const { on } of dictionary.values()) {
  for (const reading of on.map(withoutVoicing)) {
    const sound = splitReading(reading);
    if (sound && !/[ゎっ]/.test(reading)) spoken.set(sound.join("|"), reading);
  }
}
const ENDINGS_OF_LAWS = ["ん", "う", "い", "つ", "く", "き", "ち"];

function getSlips(syllable, reading) {
  const [initial, rime] = getParts(syllable, reading);
  const others = (law) =>
    [...counts.get(toCase(law)).entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([sound]) => sound)
      .filter((sound) => sound !== law.sound);
  const near = [
    ...others(initial).map((sound) => `${sound}|${rime.sound}`),
    ...others(rime).map((sound) => `${initial.sound}|${sound}`),
    ...["s", "t", "k", "h", "r", ""].map((sound) => `${sound}|${rime.sound}`),
    ...[...spoken.keys()].filter((key) => key.startsWith(`${initial.sound}|`)),
  ];
  const right = withoutVoicing(reading);
  const { length } = splitKana(right);
  return [...new Set(near.map((key) => spoken.get(key)))].filter(
    (slip) => slip && slip !== right && splitKana(slip).length === length,
  );
}

function getWrongTiles(readings, slips) {
  const right = readings.flatMap((reading) =>
    splitKana(withoutVoicing(reading)),
  );
  const starts = [0, 1, 2, 3, 4].flatMap((rank) =>
    slips.map((list) => list[rank] && splitKana(list[rank])[0]),
  );
  const mixed = starts.flatMap((start, index) => [
    start,
    ENDINGS_OF_LAWS[index],
  ]);
  return [...new Set(mixed)].filter((kana) => kana && !right.includes(kana));
}

const laws = [];
const lawIndexes = new Map();
function addLaw(law) {
  const key = toKey(law);
  if (!lawIndexes.has(key)) {
    const sounds = counts.get(toCase(law)) ?? new Map();
    const total = [...sounds.values()].reduce((sum, count) => sum + count, 0);
    lawIndexes.set(key, laws.length);
    laws.push({ ...law, hits: sounds.get(law.sound) ?? 0, total });
  }
  return lawIndexes.get(key);
}
const isMostCommon = (law) =>
  laws[law].hits === Math.max(...counts.get(toCase(laws[law])).values());

function checkSyllable(kanji, syllable) {
  const known = dictionary.get(kanji);
  const same = (reading) =>
    reading.toLowerCase().replace(/[yý]$/, (end) => (end === "y" ? "i" : "í"));
  const fits =
    SPELLINGS[kanji] === syllable ||
    known.viet.some(
      (viet) =>
        same(viet) === same(syllable) ||
        (toPlain(viet).replace(/y$/, "i") ===
          toPlain(syllable).replace(/y$/, "i") &&
          viet.normalize("NFD").match(TONES)?.[0] ===
            syllable.normalize("NFD").match(TONES)?.[0]),
    );
  if (!fits) fail(`${kanji} is not read ${syllable}`);
}

const words = read("stones-words.tsv").map(
  ([word, viet, reading, vi, en, note]) => {
    const syllables = viet.split(" ");
    const readings = reading.split(" ");
    if (word.length !== 2 || !vi || !en) fail(`${word} is incomplete`);
    const parts = Array.from(word).flatMap((kanji, index) => {
      checkSyllable(kanji, syllables[index]);
      if (!dictionary.get(kanji).on.includes(readings[index])) {
        fail(`${word}: ${kanji} is not read ${readings[index]}`);
      }
      return getParts(syllables[index], readings[index]).map(addLaw);
    });
    for (const law of parts) {
      if (!isMostCommon(law)) {
        fail(`${word} breaks the law ${toKey(laws[law])}`);
      }
    }
    const slips = readings.map((part, index) =>
      getSlips(syllables[index], part).slice(0, 6),
    );
    const wrongTiles = getWrongTiles(readings, slips);
    if (wrongTiles.length < 9 || slips.some((list) => list.length < 3)) {
      fail(`${word} has too few believable mistakes`);
    }
    return {
      word,
      syllables,
      readings,
      vi,
      en,
      note: note ?? null,
      laws: parts,
      slips,
      wrongTiles,
    };
  },
);
if (new Set(words.map(({ word }) => word)).size !== words.length) {
  fail("A word is listed twice");
}

const stones = read("stones-kanji.tsv").map(
  ([kanji, syllable, reading, reviewed]) => {
    const known = dictionary.get(kanji);
    if (!known || known.grade > ELEMENTARY_GRADES) {
      fail(`${kanji} is not taught in elementary school`);
    }
    checkSyllable(kanji, syllable);
    if (known.viet.length !== 1 && reviewed !== "*") {
      fail(`${kanji} has more than one Sino-Vietnamese reading`);
    }
    if (!known.on.includes(reading)) fail(`${kanji} is not read ${reading}`);
    return {
      kanji,
      syllable,
      reading,
      laws: getParts(syllable, reading).map(addLaw),
    };
  },
);

const conflicts = (a, b) =>
  toCase(laws[a]) === toCase(laws[b]) && laws[a].sound !== laws[b].sound;

function getCandidates({ word, syllables, laws: parts }) {
  const plain = syllables.map(toPlain);
  const usable = stones
    .map((stone, index) => ({ ...stone, index }))
    .filter(
      ({ kanji, syllable }) =>
        !word.includes(kanji) && !plain.includes(toPlain(syllable)),
    );
  const countBroken = (stone) =>
    parts.filter((law) => stone.laws.some((other) => conflicts(law, other)))
      .length;
  const honest = usable.filter((stone) => countBroken(stone) === 0);
  return {
    support: parts.map((law) =>
      honest.filter((stone) => stone.laws.includes(law)),
    ),
    broken: usable.filter(
      (stone) =>
        countBroken(stone) === 1 &&
        !stone.laws.some((law) => parts.includes(law)),
    ),
  };
}

const candidates = new Map();
words.forEach((word, index) => {
  if (new Set(word.laws).size < 4) return;
  if (word.laws.some((law) => laws[law].hits < MIN_SHARE * laws[law].total)) {
    return;
  }
  const found = getCandidates(word);
  if (
    found.broken.length > 0 &&
    found.support.every((group) => group.length >= MIN_SUPPORT)
  ) {
    candidates.set(index, found);
  }
});

let seed = 20261226;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (items) => items[Math.floor(random() * items.length)];

const falseUses = new Map();

function layStones(lock, taken) {
  const { support, broken } = candidates.get(lock);
  const chosen = [];
  const fresh = broken.filter(
    ({ index }) => (falseUses.get(index) ?? 0) < MAX_FALSE_USES,
  );
  for (const group of [...support, fresh]) {
    const free = group.filter(
      ({ kanji, syllable }) =>
        !taken.has(kanji) && !taken.has(toPlain(syllable)),
    );
    if (free.length === 0) return null;
    const stone = pick(free);
    taken.add(stone.kanji);
    taken.add(toPlain(stone.syllable));
    chosen.push(stone);
  }
  return chosen;
}

const uses = new Map();
const finalUses = new Map();
const seenPacks = new Set();
const packs = [];
const locks = [...candidates.keys()];
for (let tried = 0; tried < ATTEMPTS && packs.length < PACKS; tried += 1) {
  const chosen = [pick(locks), pick(locks), pick(locks)];
  const text = chosen.map((index) => words[index].word).join("");
  const key = [...chosen].sort((a, b) => a - b).join();
  if (new Set(text).size < 6 || seenPacks.has(key)) continue;
  if (chosen.some((index) => (uses.get(index) ?? 0) >= MAX_LOCK_USES)) continue;
  const known = new Set(chosen.flatMap((index) => words[index].laws));
  const readable = words
    .map((word, index) => ({ ...word, index }))
    .filter(
      ({ word, laws: parts }) =>
        !Array.from(word).some((kanji) => text.includes(kanji)) &&
        parts.every((law) => known.has(law)),
    )
    .filter(({ index }) => (finalUses.get(index) ?? 0) < MAX_FINAL_USES);
  if (readable.length < MIN_FINALS) continue;

  const taken = new Set(text);
  const columns = chosen.map((index) => layStones(index, taken));
  if (columns.includes(null)) continue;
  const readings = new Set(
    chosen.map((index) => words[index].readings.join("")),
  );
  const finals = readable
    .map((word) => ({ word, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ word }) => word)
    .filter(({ word, readings: parts }) => {
      if (Array.from(word).some((kanji) => taken.has(kanji))) return false;
      if (readings.has(parts.join(""))) return false;
      readings.add(parts.join(""));
      return true;
    })
    .slice(0, MAX_FINALS);
  if (finals.length < MIN_FINALS || readings.size < finals.length + 3) {
    continue;
  }

  seenPacks.add(key);
  for (const index of chosen) uses.set(index, (uses.get(index) ?? 0) + 1);
  for (const { index } of finals) {
    finalUses.set(index, (finalUses.get(index) ?? 0) + 1);
  }
  for (const column of columns) {
    const { index } = column.at(-1);
    falseUses.set(index, (falseUses.get(index) ?? 0) + 1);
  }
  packs.push({
    locks: chosen,
    stones: columns.map((column) => column.map(({ index }) => index)),
    finals: finals.map(({ index }) => index),
  });
}

writeFileSync(
  new URL("stones.json.br", import.meta.url),
  brotliCompressSync(JSON.stringify({ laws, words, stones, packs }), {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  }),
);
console.log(
  `${words.length} words, ${candidates.size} of them for columns, ${stones.length} stones, ${packs.length} packs with ${uses.size} different column words and ${new Set(packs.flatMap(({ finals }) => finals)).size} different final words`,
);
