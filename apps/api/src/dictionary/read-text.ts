import {
  type FuriganaPiece,
  type JlptLevel,
  toHiragana,
  type WordForm,
} from "@ie307/contracts";
import { deinflect, type WordClass } from "./deinflect.js";
import { addFuriganaToForm, hasKanji } from "./furigana.js";
import type {
  DictionaryEntry,
  DictionaryMatch,
  WordIndex,
} from "./word-index.js";

export type FoundWord = {
  entry: DictionaryEntry;
  /** The dictionary form in the spelling of the text. */
  dictionaryForm: string;
  forms: WordForm[];
};

export type ReadToken = {
  start: number;
  pieces: FuriganaPiece[];
  /** The most likely word first. */
  words: FoundWord[];
};

type Candidate = FoundWord & { cost: number };
type Step = {
  start: number;
  text: string;
  /** Of everything up to here. */
  cost: number;
  candidates: Candidate[];
};

const JAPANESE_RUN = /[ぁ-ゖァ-ヺー々〆ヶ〇\u3400-\u4dbf\u4e00-\u9fff]+/g;
const HIRAGANA_ONLY = /^[ぁ-ゖー]+$/;
const KATAKANA = /^[ァ-ヺー]+/;
/** 様子 and 氏名 only look like a title. */
const TITLE = /^(さん|さま|様(?!子)|ちゃん|くん|君|氏(?!名))/;
const NAME_BEFORE_TITLE =
  /^([ァ-ヺー]+|[\u4e00-\u9fff々]{1,4})(?=さん|さま|様(?!子)|ちゃん|くん|君|氏(?!名))/;
/** すごーい is すごい, コーヒー stays as it is. */
const STRETCHED = /(?<=[ぁ-ゖ])ー+/g;
const KANJI_NUMBER = /^[一二三四五六七八九十百千万〇]{2,}/;
const ENDS_IN_NUMBER = /[0-9０-９一二三四五六七八九十百千万億何数]$/;
/** Counted with, though the dictionary only calls them nouns. */
const COUNTING_NOUN = /^[分円年月日週]$/;
/** 分 is ふん, but 3分 is さんぷん, 1本 is いっぽん and 3日 is みっか. */
const CHANGES_AFTER_NUMBER = /^[はひふへほ]/;
/** Two particles in a row that belong together. */
const PARTICLE_PAIR =
  /^([のによと]は|[のがにでとへ]も|の[がをにでねよか]|[でへと]は|よ[ねな]|か[なねよ]|な[のん]|ん[でだ])$/;

/** 寒くなってきた and 買ってあげる. */
const HELPER_VERB =
  /^(くる|いく|くれる|あげる|もらう|いただく|くださる|ほしい|ある)$/;

const MAX_WORD_LENGTH = 18;
const MAX_WORDS = 3;

/** Fewer, better-known words win. A number only has to beat the others. */
const COST = {
  word: 10,
  uncommon: 9,
  common: -1.5,
  known: -4,
  level: 0.4,
  phrase: 13,
  particle: 7,
  oneKana: 26,
  rareSpelling: 13,
  otherSpelling: 1.5,
  otherReading: 5,
  kanaForKanji: [0, 0, 14, 11, 8],
  easyKanaForKanji: 0.4,
  otherKana: 9,
  form: 0.6,
  stem: 5,
  needsWordBefore: 6,
  afterNoun: -1,
  afterNumber: -3,
  suffixAfterNumber: -2,
  helperVerb: -4,
  strayParticle: 5,
  noParticleBetween: 2,
  number: 8,
  unknownChar: 28,
  unknownKatakana: 22,
  name: 8,
  /** So that 今日健二さん is not one long name. */
  nameKanji: 7,
  title: 7,
  /** How much worse the other words of a token may be than the best one. */
  otherWord: 5,
};

const LEVEL_ORDER: Record<JlptLevel, number> = {
  N5: 0,
  N4: 1,
  N3: 2,
  N2: 3,
  N1: 4,
};

const CLASS_CODES: Record<WordClass, RegExp> = {
  v1: /^(v1|v1-s|vz)$/,
  v5: /^v5/,
  aru: /^v5aru$/,
  vs: /^vs-(i|s)$/,
  vk: /^vk$/,
  adj: /^(adj-i|adj-ix|aux-adj)$/,
};

const isParticle = ({ partsOfSpeech }: DictionaryEntry) =>
  partsOfSpeech.some((code) => /^(prt|conj|cop|aux|aux-v)$/.test(code));

/** 時 as じ and 人 as じん only ever follow something. */
const needsWordBefore = ({ partsOfSpeech }: DictionaryEntry) =>
  /^(ctr|suf|n-suf)$/.test(partsOfSpeech[0] ?? "");

const isNoun = ({ partsOfSpeech }: DictionaryEntry) =>
  partsOfSpeech.some((code) => /^(n|pn|num|surname)$/.test(code));

const isLearnerWord = ({ level, vietnamese }: DictionaryEntry) =>
  Boolean(level || vietnamese);

const isCounter = (
  text: string,
  { partsOfSpeech, spelling }: DictionaryEntry,
) =>
  spelling === text &&
  (COUNTING_NOUN.test(text) ||
    partsOfSpeech.some((code) => /^(ctr|suf)$/.test(code)));

function getFamiliarityCost({
  isCommon,
  level,
  partsOfSpeech,
  spelling,
  vietnamese,
}: DictionaryEntry): number {
  if (level) return COST.known + LEVEL_ORDER[level] * COST.level;
  if (vietnamese) return COST.known + 1;
  // 写真を撮る is worth more as three words that can each be tapped.
  if (partsOfSpeech[0] === "exp" && hasKanji(spelling)) return COST.phrase;
  return isCommon ? COST.common : COST.uncommon;
}

function getSpellingCost(
  surface: string,
  text: string,
  { entry, isRareSpelling }: DictionaryMatch,
): number {
  if (isRareSpelling) return COST.rareSpelling;
  if (hasKanji(text)) {
    return entry.isUsuallyKana || entry.spelling === text
      ? 0
      : COST.otherSpelling;
  }
  if (KATAKANA.test(text) !== KATAKANA.test(entry.reading)) {
    return COST.otherKana;
  }
  if (entry.isUsuallyKana) return 0;
  const { kanaForKanji, easyKanaForKanji, otherReading } = COST;
  const cost = kanaForKanji[Math.min(surface.length, kanaForKanji.length - 1)];
  // Beginners write the first words they learn in kana.
  return (
    (entry.vietnamese ? cost * easyKanaForKanji : cost) +
    (toHiragana(entry.reading) === toHiragana(text) ? 0 : otherReading)
  );
}

/** What it costs to put a word after the one before it. */
function getJoinCost(
  previous: Step,
  textBefore: string,
  text: string,
  { entry, dictionaryForm }: FoundWord,
): number {
  const [before] = previous.candidates;
  if (before?.forms.at(-1) === "te" && HELPER_VERB.test(dictionaryForm)) {
    return COST.helperVerb;
  }
  if (needsWordBefore(entry) && text.length <= 2) {
    const isAfterWord =
      ENDS_IN_NUMBER.test(textBefore) ||
      (before !== undefined &&
        isNoun(before.entry) &&
        // 今日君に会いたい is about "you", 太郎君 is a name.
        !(text === "君" && isLearnerWord(before.entry)));
    return isAfterWord ? COST.afterNoun : COST.needsWordBefore;
  }
  if (!HIRAGANA_ONLY.test(text)) return 0;
  const isShortParticle = text.length === 1 && isParticle(entry);
  if (isShortParticle) {
    if (previous.text === "") return COST.strayParticle;
    const isAfterParticle =
      before !== undefined &&
      previous.text.length === 1 &&
      isParticle(before.entry);
    return isAfterParticle && !PARTICLE_PAIR.test(previous.text + text)
      ? COST.strayParticle
      : 0;
  }
  const isAfterNoun =
    before !== undefined &&
    !isParticle(before.entry) &&
    before.forms.length === 0;
  return isAfterNoun && !isParticle(entry) ? COST.noParticleBetween : 0;
}

function createReader(index: WordIndex) {
  const matches = new Map<string, DictionaryMatch[]>();
  const find = (text: string) => {
    const known = matches.get(text);
    if (known) return known;
    const found = index.find(text);
    matches.set(text, found);
    return found;
  };

  function getCandidates(
    surface: string,
    before: string,
    after: string,
  ): Candidate[] {
    const plain = surface.replace(STRETCHED, "");
    const isOneKana = plain.length === 1 && !hasKanji(plain);
    const isAfterNumber = ENDS_IN_NUMBER.test(before);
    const best = new Map<number, Candidate>();

    for (const { text, wordClass, forms } of deinflect(plain)) {
      for (const match of find(text)) {
        const { entry } = match;
        const fits =
          wordClass === null ||
          entry.partsOfSpeech.some((code) => CLASS_CODES[wordClass].test(code));
        if (!fits) continue;

        let cost =
          COST.word +
          getFamiliarityCost(entry) +
          getSpellingCost(plain, text, match) +
          forms.length * COST.form;
        if (forms.at(-1) === "stem") cost += COST.stem;
        if (surface !== plain) cost += COST.form;
        if (isOneKana) {
          const isFitting =
            isParticle(entry) && wordClass === null && entry.reading === plain;
          cost = isFitting ? COST.particle : COST.oneKana;
        }
        if (isAfterNumber && isCounter(text, entry)) {
          cost += entry.partsOfSpeech.includes("suf")
            ? COST.suffixAfterNumber
            : COST.afterNumber;
        }
        if (text === "何") {
          const isNan = /^[でとだのてな\u4e00-\u9fff]/.test(after);
          cost += (entry.reading === "なん") === isNan ? -1 : 1;
        }

        const known = best.get(entry.id);
        if (known && known.cost <= cost) continue;
        best.set(entry.id, { entry, dictionaryForm: text, forms, cost });
      }
    }
    return [...best.values()];
  }

  /** A word that it does not know in front of さん. リンさん is no phosphorus. */
  function findName(rest: string): string | undefined {
    const name = NAME_BEFORE_TITLE.exec(rest)?.[0];
    const isWord =
      name !== undefined &&
      find(name).some(
        ({ entry }) =>
          hasKanji(name) ||
          (KATAKANA.test(entry.reading) && isLearnerWord(entry)),
      );
    return isWord ? undefined : name;
  }

  /** さん in アオイさん, 田中さん and Linhさん. */
  function findTitle(
    { text, candidates: [before] }: Step,
    textBefore: string,
    rest: string,
  ): string | undefined {
    const isAfterName = before
      ? before.entry.partsOfSpeech.includes("surname")
      : text !== "" || /\p{Script=Latin}$/u.test(textBefore);
    return isAfterName ? TITLE.exec(rest)?.[0] : undefined;
  }

  /** The cheapest way to cut a run of Japanese text into words. */
  function readRun(run: string, textBefore: string): ReadToken[] {
    const steps: (Step | null)[] = [
      { start: 0, text: "", cost: 0, candidates: [] },
      ...Array.from({ length: run.length }, () => null),
    ];
    const offer = (
      previous: Step,
      start: number,
      end: number,
      cost: number,
      candidates: Candidate[] = [],
    ) => {
      const total = previous.cost + cost;
      const known = steps[end];
      if (known && known.cost <= total) return;
      steps[end] = {
        start,
        text: run.slice(start, end),
        cost: total,
        candidates,
      };
    };

    for (let start = 0; start < run.length; start += 1) {
      const previous = steps[start];
      if (!previous) continue;
      const before = textBefore + run.slice(0, start);
      const rest = run.slice(start);
      const title = findTitle(previous, textBefore, rest);
      if (title) {
        const titles = getCandidates(title, before, "").filter(({ entry }) =>
          needsWordBefore(entry),
        );
        offer(previous, start, start + title.length, COST.title, titles);
        continue;
      }
      const name = findName(rest);
      if (name) {
        const extra = hasKanji(name) ? name.length * COST.nameKanji : 0;
        offer(previous, start, start + name.length, COST.name + extra);
      }
      const longest = Math.min(rest.length, MAX_WORD_LENGTH);
      for (let length = 1; length <= longest; length += 1) {
        const text = rest.slice(0, length);
        const candidates = getCandidates(text, before, rest.slice(length))
          .map((item) => ({
            ...item,
            cost: item.cost + getJoinCost(previous, before, text, item),
          }))
          .sort((a, b) => a.cost - b.cost);
        if (candidates.length > 0) {
          const end = start + length;
          offer(previous, start, end, candidates[0].cost, candidates);
        }
      }

      offer(previous, start, start + 1, COST.unknownChar);
      const number = KANJI_NUMBER.exec(rest)?.[0];
      if (number) offer(previous, start, start + number.length, COST.number);
      const katakana = KATAKANA.exec(rest)?.[0];
      if (katakana && !KATAKANA.test(run[start - 1] ?? "")) {
        const end = start + katakana.length;
        offer(previous, start, end, COST.unknownKatakana);
      }
    }

    const tokens: ReadToken[] = [];
    let end = run.length;
    while (end > 0) {
      const step = steps[end];
      if (!step) break;
      tokens.unshift(toToken(step, textBefore + run.slice(0, step.start)));
      end = step.start;
    }
    return tokens;
  }

  return readRun;
}

function toToken(
  { start, text, candidates }: Step,
  textBefore: string,
): ReadToken {
  const [best] = candidates;
  if (!best) return { start, pieces: [{ text, reading: null }], words: [] };
  const changes =
    ENDS_IN_NUMBER.test(textBefore) &&
    (CHANGES_AFTER_NUMBER.test(best.entry.reading) || text === "日");
  return {
    start,
    pieces: changes
      ? [{ text, reading: null }]
      : addFuriganaToForm(text, best.dictionaryForm, best.entry.reading),
    words: candidates
      .filter(({ cost }) => cost <= best.cost + COST.otherWord)
      .slice(0, MAX_WORDS)
      .map(({ cost: _cost, ...word }) => word),
  };
}

/** Cuts a text into dictionary words. Every character is in one token. */
export function readText(index: WordIndex, text: string): ReadToken[] {
  const readRun = createReader(index);
  const tokens: ReadToken[] = [];
  let end = 0;
  const addOther = (until: number) => {
    if (until === end) return;
    const pieces = [{ text: text.slice(end, until), reading: null }];
    tokens.push({ start: end, pieces, words: [] });
  };
  for (const { 0: run, index: start } of text.matchAll(JAPANESE_RUN)) {
    addOther(start);
    for (const token of readRun(run, text.slice(0, start))) {
      tokens.push({ ...token, start: start + token.start });
    }
    end = start + run.length;
  }
  addOther(text.length);
  return tokens;
}
