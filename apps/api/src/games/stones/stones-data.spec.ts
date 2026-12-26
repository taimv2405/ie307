import { removeKanaMark, splitKana, STONES_TILES } from "@ie307/contracts";
import { beforeAll, describe, expect, it } from "vitest";
import { NounDictionary, type NounSource } from "../noun-dictionary.js";
import { type StonesData, StonesLibrary } from "./stones-library.js";
import { getStonesResult, readHeard } from "./stones.js";

let data: StonesData;
let dictionary: NounSource;

beforeAll(async () => {
  data = await new StonesLibrary().load();
  dictionary = await new NounDictionary().load();
});

const toPlain = (syllable: string) =>
  syllable
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300\u0301\u0303\u0309\u0323]/g, "")
    .normalize("NFC");

function breaks(stoneLaws: number[], law: number) {
  const { part, viet, sound } = data.laws[law];
  return stoneLaws.some((index) => {
    const other = data.laws[index];
    return other.part === part && other.viet === viet && other.sound !== sound;
  });
}

describe("the words", () => {
  it("are complete, and read the way the dictionary says", () => {
    expect(data.words.length).toBeGreaterThanOrEqual(150);
    for (const { word, syllables, readings, vi, en, laws } of data.words) {
      expect(word, word).toMatch(/^\p{Script=Han}{2}$/u);
      expect(syllables, word).toHaveLength(2);
      expect(readings.join(""), word).toMatch(/^[ぁ-ゖ]+$/);
      expect(vi.trim() && en.trim(), word).toBeTruthy();
      expect(laws, word).toHaveLength(4);
      const known = dictionary.find(word).map(({ reading }) => reading);
      expect(known, word).toContain(readings.join(""));
    }
    expect(new Set(data.words.map(({ word }) => word)).size).toBe(
      data.words.length,
    );
  });

  it("follow laws that hold more often than any other", () => {
    for (const { word, laws } of data.words) {
      for (const law of laws) {
        const { part, viet, hits, total } = data.laws[law];
        const rivals = data.laws.filter(
          (other) => other.part === part && other.viet === viet,
        );
        expect(hits, word).toBe(Math.max(...rivals.map((rival) => rival.hits)));
        expect(hits, word).toBeLessThanOrEqual(total);
      }
    }
  });

  it("have enough wrong tiles, and none of them is needed", () => {
    for (const { word, readings, wrongTiles, slips } of data.words) {
      const needed = readings.flatMap((reading) =>
        splitKana(removeKanaMark(reading)),
      );
      expect(needed.length + wrongTiles.length, word).toBeGreaterThanOrEqual(
        STONES_TILES,
      );
      expect(new Set(wrongTiles).size, word).toBe(wrongTiles.length);
      for (const tile of wrongTiles) {
        expect(needed, word).not.toContain(tile);
        expect(removeKanaMark(tile), word).toBe(tile);
      }
      slips.forEach((list, index) => {
        const right = removeKanaMark(readings[index]);
        expect(list.length, word).toBeGreaterThanOrEqual(3);
        for (const slip of list) {
          expect(slip, word).not.toBe(right);
          expect(splitKana(slip), word).toHaveLength(splitKana(right).length);
        }
      });
    }
  });
});

describe("every pack", () => {
  it("has three lock words without a common kanji", () => {
    expect(data.packs.length).toBeGreaterThanOrEqual(120);
    for (const { locks, stones } of data.packs) {
      expect(locks).toHaveLength(3);
      expect(stones).toHaveLength(3);
      const text = locks.map((index) => data.words[index].word).join("");
      expect(new Set(text).size, text).toBe(6);
      for (const index of locks) {
        const { word, laws } = data.words[index];
        expect(new Set(laws).size, word).toBe(4);
      }
    }
  });

  it("has one stone for each law of a column, and one that breaks a law", () => {
    for (const pack of data.packs) {
      const all = pack.stones.flat().map((index) => data.stones[index].kanji);
      expect(new Set(all).size).toBe(15);
      pack.locks.forEach((lock, column) => {
        const { word, syllables, laws } = data.words[lock];
        const stones = pack.stones[column].map((index) => data.stones[index]);
        expect(stones, word).toHaveLength(5);
        laws.forEach((law, index) => {
          expect(stones[index].laws, word).toContain(law);
          expect(
            laws.some((other) => breaks(stones[index].laws, other)),
            word + stones[index].kanji,
          ).toBe(false);
        });
        const [falseStone] = stones.slice(4);
        const broken = laws.filter((law) => breaks(falseStone.laws, law));
        expect(broken, word).toHaveLength(1);
        expect(laws, word).not.toEqual(
          expect.arrayContaining([falseStone.laws[0]]),
        );
        expect(laws, word).not.toEqual(
          expect.arrayContaining([falseStone.laws[1]]),
        );
        const plain = syllables.map(toPlain);
        for (const { kanji, syllable } of stones) {
          expect(word).not.toContain(kanji);
          expect(plain, word).not.toContain(toPlain(syllable));
        }
      });
    }
  });

  it("has final words that only need laws of its columns", () => {
    for (const { locks, stones, finals } of data.packs) {
      const taught = new Set(locks.flatMap((lock) => data.words[lock].laws));
      const shown = [
        ...locks.map((lock) => data.words[lock].word),
        ...stones.flat().map((stone) => data.stones[stone].kanji),
      ].join("");
      expect(finals.length).toBeGreaterThanOrEqual(6);
      expect(new Set(finals).size).toBe(finals.length);
      const readings = finals.map((index) =>
        data.words[index].readings.join(""),
      );
      expect(new Set(readings).size).toBe(readings.length);
      for (const index of finals) {
        const { word, laws } = data.words[index];
        expect(
          laws.every((law) => taught.has(law)),
          word,
        ).toBe(true);
        expect(
          Array.from(word).some((kanji) => shown.includes(kanji)),
          word,
        ).toBe(false);
      }
    }
  });
});

describe("the library", () => {
  it("does not repeat a pack for either player", async () => {
    const library = new StonesLibrary();
    const packs = (await library.load()).packs.slice(0, 5);
    const drawn = [1, 2, 3, 4].map((other) =>
      library.drawPack({ packs }, [100, other]),
    );
    expect(new Set(drawn).size).toBe(4);
    const last = library.drawPack({ packs }, [100, 200]);
    expect(drawn).not.toContain(last);
    expect(packs).toContain(library.drawPack({ packs }, [100, 200]));
  });
});

describe("speech", () => {
  it("is shown as kana, whatever the device wrote", () => {
    expect(
      readHeard(
        ["損失", "ソンシツ", "そんしつ。", "コーエン"],
        (text) => dictionary.find(text),
        data.words,
      ),
    ).toEqual(["そんしつ", "こうえん"]);
    expect(
      readHeard(["hello"], (text) => dictionary.find(text), data.words),
    ).toEqual([]);
  });
});

it("a higher score wins", () => {
  const toPlayer = (id: number, score: number) => ({
    id,
    score,
    level: "N5" as const,
    lives: 0,
    hints: 0,
  });
  expect(getStonesResult({ players: [toPlayer(1, 3), toPlayer(2, 5)] })).toBe(
    2,
  );
  expect(getStonesResult({ players: [toPlayer(1, 4), toPlayer(2, 4)] })).toBe(
    "draw",
  );
});
