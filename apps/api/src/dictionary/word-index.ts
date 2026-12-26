import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { brotliDecompress } from "node:zlib";
import { type JlptLevel, toHiragana } from "@ie307/contracts";
import { Injectable } from "@nestjs/common";

export type DictionaryEntry = {
  id: number;
  /** How the word is usually written. */
  spelling: string;
  reading: string;
  isCommon: boolean;
  isUsuallyKana: boolean;
  level: JlptLevel | null;
  /** JMdict codes of every sense, like "v1" and "vt". */
  partsOfSpeech: string[];
  senses: { partsOfSpeech: string[]; glosses: string[] }[];
  vietnamese: string | null;
};

export type DictionaryMatch = {
  entry: DictionaryEntry;
  /** Hardly anyone writes the word like this. */
  isRareSpelling: boolean;
};

export type WordIndex = {
  /** Every word that is written or read exactly like this. */
  find(text: string): DictionaryMatch[];
};

const FILE = new URL("./data/words.txt.br", import.meta.url);
const KANA_ONLY = /^[ぁ-ゖァ-ヺー]+$/;
const TAB = 9;
const NEWLINE = 10;

const split = (text: string, by: string) => (text ? text.split(by) : []);

/**
 * Searches the file as it is: sorted spellings first, then the words. That
 * takes a fraction of the memory of 200,000 objects.
 */
export function createWordIndex(file: Buffer): WordIndex {
  const lineStarts = [0];
  for (
    let at = file.indexOf(NEWLINE);
    at !== -1;
    at = file.indexOf(NEWLINE, at + 1)
  ) {
    lineStarts.push(at + 1);
  }
  const starts = Uint32Array.from(lineStarts);
  const readLine = (line: number) =>
    file.toString("utf8", starts[line], starts[line + 1] - 1);
  const spellingCount = Number(readLine(0));

  function findSpelling(key: Buffer): string | null {
    let low = 1;
    let high = spellingCount;
    while (low <= high) {
      const middle = (low + high) >> 1;
      const start = starts[middle];
      const end = file.indexOf(TAB, start);
      const order = file.compare(key, 0, key.length, start, end);
      if (order === 0)
        return file.toString("utf8", end + 1, starts[middle + 1] - 1);
      if (order < 0) low = middle + 1;
      else high = middle - 1;
    }
    return null;
  }

  function readEntry(id: number): DictionaryEntry {
    const [spelling, reading, marks, level, partsOfSpeech, senses, vietnamese] =
      readLine(spellingCount + 1 + id).split("\t");
    return {
      id,
      spelling,
      reading: reading || spelling,
      isCommon: marks.includes("c"),
      isUsuallyKana: marks.includes("k"),
      level: level ? (`N${level}` as JlptLevel) : null,
      partsOfSpeech: split(partsOfSpeech, ","),
      senses: senses.split("|").map((sense) => {
        const colon = sense.indexOf(":");
        return {
          partsOfSpeech: split(sense.slice(0, colon), ","),
          glosses: sense.slice(colon + 1).split(";"),
        };
      }),
      vietnamese: vietnamese || null,
    };
  }

  return {
    find(text) {
      const key = KANA_ONLY.test(text) ? toHiragana(text) : text;
      const numbers = findSpelling(Buffer.from(key));
      return split(numbers ?? "", ",").map((number) => ({
        entry: readEntry(Number.parseInt(number, 36)),
        isRareSpelling: number.endsWith("!"),
      }));
    },
  };
}

@Injectable()
export class WordIndexFile {
  private index: Promise<WordIndex> | null = null;

  /** Read when the first word is looked up. */
  load(): Promise<WordIndex> {
    this.index ??= readFile(FILE)
      .then((file) => promisify(brotliDecompress)(file))
      .then(createWordIndex);
    return this.index;
  }
}
