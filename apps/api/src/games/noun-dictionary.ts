import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { brotliDecompress } from "node:zlib";
import {
  getShiritoriEnd,
  getShiritoriStart,
  toHiragana,
} from "@ie307/contracts";
import { Injectable } from "@nestjs/common";

export type Noun = { word: string; reading: string; meaning: string };

export type NounSource = {
  /** Every noun that is written or read like this, the best known first. */
  find(text: string): Noun[];
  /** Well-known nouns that keep a game of shiritori going. */
  getCommon(startKana: string): readonly Noun[];
};

const FILE = new URL("./data/nouns.txt.br", import.meta.url);
const KANA_ONLY = /^[ぁ-ゖァ-ヺー]+$/;
const NOISE = /[\s。、．，.,!?！？「」]/g;

/**
 * Keeps the list as one text and searches it. That takes a few milliseconds
 * and far less memory than 200,000 objects.
 */
export function createNounSource(text: string): NounSource {
  const common = new Map<string, Noun[]>();

  function readLine(position: number): Noun & { isCommon: boolean } {
    const start = text.lastIndexOf("\n", position - 1) + 1;
    const [key, reading, word, isCommon, meaning] = text
      .slice(start, text.indexOf("\n", start))
      .split("\t");
    return {
      word,
      reading: reading || key,
      meaning,
      isCommon: isCommon === "1",
    };
  }

  function findAll(needle: string): (Noun & { isCommon: boolean })[] {
    const found = [];
    let at = text.indexOf(needle);
    while (at !== -1) {
      found.push(readLine(at + 1));
      at = text.indexOf(needle, at + needle.length - 1);
    }
    return found;
  }

  for (const noun of findAll("\t1\t")) {
    if (getShiritoriEnd(noun.reading) === "ん") continue;
    const start = getShiritoriStart(noun.reading);
    const { word, reading, meaning } = noun;
    const group = common.get(start);
    if (group) group.push({ word, reading, meaning });
    else common.set(start, [{ word, reading, meaning }]);
  }

  return {
    find(raw) {
      const wanted = raw.replace(NOISE, "");
      if (!wanted) return [];
      if (KANA_ONLY.test(wanted)) {
        return findAll(`\n${toHiragana(wanted)}\t`).map(
          ({ word, reading, meaning }) => ({ word, reading, meaning }),
        );
      }
      return findAll(`,${wanted},`)
        .sort((a, b) => Number(b.isCommon) - Number(a.isCommon))
        .map(({ reading, meaning }) => ({ word: wanted, reading, meaning }));
    },
    getCommon: (startKana) => common.get(startKana) ?? [],
  };
}

@Injectable()
export class NounDictionary {
  private source: Promise<NounSource> | null = null;

  /** Read when the first game needs it, as most runs of the API never do. */
  load(): Promise<NounSource> {
    this.source ??= readFile(FILE)
      .then((file) => promisify(brotliDecompress)(file))
      .then((text) => createNounSource(text.toString("utf8")));
    return this.source;
  }
}
