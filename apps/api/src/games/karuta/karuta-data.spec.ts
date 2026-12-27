import {
  JLPT_LEVELS,
  type JlptLevel,
  KARUTA_CARDS,
  toHiragana,
} from "@ie307/contracts";
import { beforeAll, describe, expect, it } from "vitest";
import {
  hurry,
  jumpAtNoun,
  playOut,
  type Strategy,
  toRandom,
  waitForParticle,
} from "../../../test/karuta-simulation.js";
import { getCall, getMat, startKaruta } from "./karuta.js";
import { planTouch } from "./karuta-bot.js";
import { KarutaLibrary, type KarutaRow } from "./karuta-library.js";
import { canShareWell, drawPack, mightFitCall } from "./karuta-pack.js";

let rows: KarutaRow[];

beforeAll(async () => {
  rows = await new KarutaLibrary().load();
});

const toPlayers = (levels: [JlptLevel, JlptLevel]) =>
  levels.map((level, index) => ({
    id: index + 1,
    level,
    score: 0,
    lives: 0,
    hints: 0,
  }));

describe("the pairs", () => {
  it("are enough, and complete", () => {
    expect(rows.length).toBeGreaterThanOrEqual(130);
    expect(new Set(rows.map(({ id }) => id)).size).toBe(rows.length);
    expect(new Set(rows.map(({ verb }) => verb)).size).toBeGreaterThanOrEqual(
      45,
    );
    expect(
      rows.filter(({ level }) => level === "N5" || level === "N4").length,
    ).toBeGreaterThanOrEqual(60);
    for (const { alsoFits, mightFit, ...row } of rows) {
      expect(row.id, row.id).toMatch(/^[a-z]+(-[a-z]+)+$/);
      for (const [name, value] of Object.entries(row)) {
        expect(value, `${row.id} ${name}`).toBeTruthy();
      }
      expect(JLPT_LEVELS, row.id).toContain(row.level);
      expect(alsoFits, row.id).not.toContain(row.id);
      expect(mightFit, row.id).not.toContain(row.id);
      expect(new Set([...alsoFits, ...mightFit]).size, row.id).toBe(
        alsoFits.length + mightFit.length,
      );
      for (const other of [...alsoFits, ...mightFit]) {
        expect(
          rows.some(({ id }) => id === other),
          `${row.id} ${other}`,
        ).toBe(true);
      }
    }
  });

  it("have readings in kana that match what is written", () => {
    for (const row of rows) {
      const halves = [
        [row.noun, row.nounReading],
        [row.verb, row.verbReading],
        [row.ending.replace(/？$/, ""), row.endingReading],
      ];
      for (const [text, reading] of halves) {
        expect(reading, row.id).toMatch(/^[ぁ-ゖァ-ヺー]+$/);
        const last = /[ぁ-ゖ]+$/.exec(text)?.[0] ?? "";
        expect(reading.endsWith(last), `${text} ${reading}`).toBe(true);
      }
    }
  });

  it("have a situation that ends with the first half", () => {
    for (const row of rows) {
      const { situation, situationReading, noun, nounReading, particle } = row;
      expect(situation.endsWith(noun + particle), row.id).toBe(true);
      expect(situation.length, row.id).toBeLessThanOrEqual(30);
      expect(
        toHiragana(situationReading.replace(/\s/g, "")).endsWith(
          toHiragana(nounReading + particle),
        ),
        row.id,
      ).toBe(true);
      expect(situation.length, row.id).toBeGreaterThan(
        noun.length + particle.length,
      );
    }
  });

  it("come in families that differ in what follows the noun", () => {
    const families = new Map<string, KarutaRow[]>();
    for (const row of rows) {
      families.set(row.family, [...(families.get(row.family) ?? []), row]);
    }
    expect(families.size).toBeGreaterThanOrEqual(40);
    for (const [family, members] of families) {
      expect(members.length, family).toBeGreaterThanOrEqual(2);
      expect(new Set(members.map(({ noun }) => noun)).size, family).toBe(1);
      expect(
        new Set(members.map(({ particle }) => particle)).size,
        family,
      ).toBe(members.length);
    }
  });
});

describe("a mat", () => {
  it.each(JLPT_LEVELS)("is fair in every reading of a %s match", (level) => {
    for (let seed = 0; seed < 120; seed += 1) {
      const players = toPlayers([level, seed % 2 ? level : "N3"]);
      const match = startKaruta(players, rows, new Map(), toRandom(seed));
      expect(match.cards).toHaveLength(KARUTA_CARDS);

      playOut(match, [planTouch, planTouch], (reading) => {
        const mat = getMat(match);
        for (const key of ["verb", "verbReading"] as const) {
          expect(new Set(mat.map(({ row }) => row[key])).size).toBe(mat.length);
        }
        const heard = mat.map(
          ({ row }) => toHiragana(row.nounReading) + row.particle,
        );
        expect(new Set(heard).size).toBe(mat.length);
        const { row, cardId } = reading;
        expect(
          heard.includes(toHiragana(row.nounReading) + row.particle),
          `${seed}: ${row.id}`,
        ).toBe(cardId !== null);
        const fitting = mat.filter(
          (card) =>
            card.row.id === row.id || row.alsoFits.includes(card.row.id),
        );
        expect(
          fitting.map(({ id }) => id),
          `${seed}: ${row.id}`,
        ).toEqual(cardId === null ? [] : [cardId]);
        if (cardId === null) {
          expect(
            mat.filter((card) => mightFitCall(row, card.row)),
            `${seed}: ${row.id}`,
          ).toEqual([]);
        }
        const { lead, text } = getCall(match, 1);
        expect((lead?.text ?? "") + text).toBe(
          reading.isSituation ? row.situation : row.noun + row.particle,
        );
      });
    }
  });

  it("keeps weaker fits apart too, also when most pairs are known", () => {
    for (const level of JLPT_LEVELS) {
      for (let seed = 0; seed < 60; seed += 1) {
        const random = toRandom(seed);
        const known = new Map(
          rows
            .filter(() => random() < 0.85)
            .map(({ id }) => [id, { reads: 5, takes: 3, bestMs: 900 }]),
        );
        const mat = drawPack(rows, level, [known, new Map()], random).flat();
        expect(mat).toHaveLength(KARUTA_CARDS);
        for (const row of mat) {
          const others = mat.filter((other) => other !== row);
          expect(canShareWell(row, others), `${level} ${row.id}`).toBe(true);
        }
      }
    }
  });

  it("never repeats a situation, and differs every time", () => {
    const mats = new Set<string>();
    for (let seed = 0; seed < 200; seed += 1) {
      const match = startKaruta(
        toPlayers(["N4", "N4"]),
        rows,
        new Map(),
        toRandom(seed),
      );
      mats.add(
        match.cards
          .map(({ row }) => row.id)
          .sort()
          .join(),
      );
      const heard: string[] = [];
      playOut(match, [planTouch, planTouch], ({ row, isSituation }) => {
        if (isSituation) heard.push(row.id);
      });
      expect(new Set(heard).size).toBe(heard.length);
    }
    expect(mats.size).toBeGreaterThan(185);
  });
});

describe("many matches between machines", () => {
  function playMany(
    levels: [JlptLevel, JlptLevel],
    strategies: [Strategy, Strategy],
    count = 300,
  ) {
    const games = Array.from({ length: count }, (_, seed) => {
      const match = startKaruta(
        toPlayers(levels),
        rows,
        new Map(),
        toRandom(seed * 7919 + 1),
      );
      return playOut(match, strategies);
    });
    const minutes = games.map(({ ms }) => ms / 60_000).sort((a, b) => a - b);
    return {
      wins: games.filter(({ result }) => result === 1).length / count,
      draws: games.filter(({ result }) => result === "draw").length / count,
      median: minutes[Math.floor(count / 2)],
      longest: minutes[Math.floor(count * 0.95)],
    };
  }

  it.each(["N5", "N3", "N1"] as const)(
    "last 3 to 7 minutes and are even at %s",
    (level) => {
      const { wins, draws, median, longest } = playMany(
        [level, level],
        [planTouch, planTouch],
      );
      expect(median).toBeGreaterThan(3);
      expect(median).toBeLessThan(6);
      expect(longest).toBeLessThan(7);
      expect(wins).toBeGreaterThan(0.4);
      expect(wins).toBeLessThan(0.6);
      expect(draws).toBeLessThan(0.05);
    },
  );

  it.each(["N5", "N3", "N1"] as const)(
    "are lost by who touches at the noun at %s",
    (level) => {
      expect(playMany([level, level], [hurry, planTouch]).wins).toBeLessThan(
        0.2,
      );
      expect(
        playMany([level, level], [jumpAtNoun, waitForParticle]).wins,
      ).toBeLessThan(0.2);
    },
  );

  it("give the weaker one a chance", () => {
    const { wins } = playMany(["N5", "N3"], [planTouch, planTouch]);
    expect(wins).toBeGreaterThan(0.15);
    expect(wins).toBeLessThan(0.5);
  });
});
