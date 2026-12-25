import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { brotliDecompress } from "node:zlib";
import { Injectable } from "@nestjs/common";

export type Law = {
  part: "initial" | "rime";
  viet: string;
  sound: string;
  hits: number;
  total: number;
};

export type StonesWord = {
  word: string;
  syllables: string[];
  readings: string[];
  vi: string;
  en: string;
  note: string | null;
  laws: number[];
  slips: string[][];
  wrongTiles: string[];
};

export type StoneKanji = {
  kanji: string;
  syllable: string;
  reading: string;
  laws: number[];
};

export type StonesPack = {
  locks: number[];
  stones: number[][];
  finals: number[];
};

export type StonesData = {
  laws: Law[];
  words: StonesWord[];
  stones: StoneKanji[];
  packs: StonesPack[];
};

const FILE = new URL("../data/stones.json.br", import.meta.url);
const REMEMBERED_PACKS = 60;

@Injectable()
export class StonesLibrary {
  private source: Promise<StonesData> | null = null;
  private data: StonesData | null = null;
  private readonly recent = new Map<number, number[]>();

  load(): Promise<StonesData> {
    this.source ??= readFile(FILE)
      .then((file) => promisify(brotliDecompress)(file))
      .then((text) => {
        this.data = JSON.parse(text.toString("utf8")) as StonesData;
        return this.data;
      });
    return this.source;
  }

  get loaded(): StonesData {
    if (!this.data) throw new Error("The stones have not been loaded");
    return this.data;
  }

  drawPack(
    { packs }: Pick<StonesData, "packs">,
    playerIds: number[],
    random: () => number = Math.random,
  ): StonesPack {
    const recent = playerIds.flatMap((id) => this.recent.get(id) ?? []);
    const recentLocks = new Set(recent.flatMap((index) => packs[index].locks));
    const all = packs.map((_, index) => index);
    const unseen = all.filter((index) => !recent.includes(index));
    const fresh = unseen.filter(
      (index) => !packs[index].locks.some((lock) => recentLocks.has(lock)),
    );
    const choices = [fresh, unseen, all].find((group) => group.length > 0)!;
    const drawn = choices[Math.floor(random() * choices.length)];
    for (const id of playerIds) {
      const seen = [...(this.recent.get(id) ?? []), drawn];
      this.recent.set(id, seen.slice(-REMEMBERED_PACKS));
    }
    return packs[drawn];
  }
}
