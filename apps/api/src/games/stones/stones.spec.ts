import {
  addKanaMark,
  type GamePlayer,
  type StonesState,
  stonesStateSchema,
} from "@ie307/contracts";
import { ConflictException } from "@nestjs/common";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { type StonesData, StonesLibrary } from "./stones-library.js";
import {
  chooseStone,
  misread,
  readFinalWord,
  thinkOfReading,
} from "./stones-bot.js";
import {
  answerFinalWord,
  continueStones,
  getStartSound,
  isFinalDone,
  markReady,
  openColumn,
  passTurn,
  startStones,
  type StonesMatch,
  timeOutTurn,
  toReading,
  toStonesView,
  turnStone,
} from "./stones.js";

const ALICE = 1;
const BOB = 2;
const nothing = () => [];
const half = () => 0.5;

let data: StonesData;
let players: GamePlayer[];
let match: StonesMatch;

beforeAll(async () => {
  data = await new StonesLibrary().load();
});

beforeEach(() => {
  players = [ALICE, BOB].map((id) => ({
    id,
    level: "N5",
    score: 0,
    lives: 0,
    hints: 0,
  }));
  match = startStones(players, ALICE, data, data.packs[0]);
});

const getScore = (id: number) =>
  players.find((player) => player.id === id)!.score;
const getReading = (column: number) =>
  match.columns[column].word.readings.join("");

function dig(column = 0) {
  const stone = match.columns[column].stones.findIndex(({ isDown }) => isDown);
  turnStone(match, match.turnId, { turn: match.turn, column, stone });
}

function guess(column: number, answer: string) {
  openColumn(
    match,
    match.turnId,
    { turn: match.turn, column, answers: [answer] },
    nothing,
  );
}

const pass = () => passTurn(match, match.turnId, match.turn);

function digEverything() {
  while (match.lastTurnsLeft === null) {
    dig(match.columns.findIndex(({ stones }) => stones.some((s) => s.isDown)));
    pass();
  }
}

function goToFinal() {
  for (const column of [0, 1, 2]) {
    dig(column);
    guess(column, getReading(column));
    continueStones(match);
  }
}

describe("a turn", () => {
  it("needs exactly one stone before a guess or the end of the turn", () => {
    expect(() => guess(0, getReading(0))).toThrow(ConflictException);
    expect(pass).toThrow(ConflictException);

    dig(0);
    expect(() => dig(1)).toThrow(ConflictException);
    expect(match.lastMove).toEqual({
      playerId: ALICE,
      turned: { column: 0, stone: 0 },
      guess: null,
      timedOut: false,
    });

    pass();
    expect(match).toMatchObject({ turnId: BOB, turn: 2, hasTurned: false });
  });

  it("belongs to one player, and an old request cannot reach the next one", () => {
    const first = { turn: 1, column: 0, stone: 0 };
    expect(() => turnStone(match, BOB, first)).toThrow(ConflictException);
    turnStone(match, ALICE, first);
    expect(() => turnStone(match, ALICE, first)).toThrow(ConflictException);
    const answers = [getReading(0)];
    openColumn(match, ALICE, { turn: 1, column: 0, answers }, nothing);
    expect(() =>
      openColumn(match, ALICE, { turn: 1, column: 0, answers }, nothing),
    ).toThrow(ConflictException);
    expect(getScore(ALICE)).toBe(5);

    continueStones(match);
    dig(1);
    pass();
    dig(1);
    expect(() => passTurn(match, ALICE, 1)).toThrow(ConflictException);
  });

  it("turns a stone by chance when the time runs out", () => {
    timeOutTurn(match, half);
    const isDown = match.columns.flatMap(({ stones }) =>
      stones.map((stone) => stone.isDown),
    );
    expect(isDown.filter((down) => !down)).toHaveLength(1);
    expect(match.turnId).toBe(BOB);
    expect(match.lastMove).toMatchObject({ playerId: ALICE, timedOut: true });
    expect(match.lastMove?.turned).not.toBeNull();

    dig(0);
    const { turned } = match.lastMove!;
    timeOutTurn(match, half);
    expect(match.lastMove).toMatchObject({
      playerId: BOB,
      timedOut: true,
      turned,
    });
    expect(match.turnId).toBe(ALICE);
  });

  it("cannot turn a stone twice or in an open column", () => {
    dig(0);
    guess(0, getReading(0));
    continueStones(match);
    const stone = { turn: match.turn, stone: 1, column: 0 };
    expect(() => turnStone(match, BOB, stone)).toThrow(ConflictException);
    dig(1);
    pass();
    const again = { turn: match.turn, stone: 0, column: 1 };
    expect(() => turnStone(match, ALICE, again)).toThrow(ConflictException);
  });
});

describe("opening a column", () => {
  it("is worth one point and one for each stone that is still down", () => {
    dig(0);
    pass();
    dig(0);
    guess(0, getReading(0));
    expect(getScore(BOB)).toBe(4);
    expect(getScore(ALICE)).toBe(0);
    expect(match).toMatchObject({
      phase: "reveal",
      revealed: [0],
      turnId: ALICE,
    });
    expect(match.lastMove?.guess).toMatchObject({ isRight: true, points: 4 });
  });

  it("costs two points for the opponent and shuts the column for one turn", () => {
    dig(0);
    guess(0, "ああああ");
    expect(getScore(ALICE)).toBe(0);
    expect(getScore(BOB)).toBe(2);
    expect(match.columns[0].blocked).toEqual([{ playerId: ALICE, turn: 3 }]);
    expect(match.lastMove?.guess).toEqual({
      column: 0,
      reading: "ああああ",
      isRight: false,
      points: 2,
    });

    dig(1);
    pass();
    dig(0);
    expect(() => guess(0, getReading(0))).toThrow(ConflictException);
    pass();
    dig(1);
    pass();
    dig(1);
    guess(0, getReading(0));
    expect(getScore(ALICE)).toBe(4);
  });

  it("can be shut for both at once", () => {
    dig(0);
    guess(0, "ああああ");
    dig(0);
    guess(0, "いいいい");
    expect(match.columns[0].blocked.map(({ playerId }) => playerId)).toEqual([
      ALICE,
      BOB,
    ]);
    expect([getScore(ALICE), getScore(BOB)]).toEqual([2, 2]);
  });

  it("goes by the reading, not by the kanji", () => {
    const { word } = match.columns[0].word;
    const reading = getReading(0);
    const homophone = (text: string) =>
      text === "同音" ? [{ word: text, reading, meaning: "" }] : [];
    for (const answers of [[word], ["同音"], ["違う", `${reading}。`]]) {
      match = startStones(players, ALICE, data, data.packs[0], half);
      const column = match.columns.findIndex((item) => item.word.word === word);
      dig(column);
      openColumn(match, ALICE, { turn: 1, column, answers }, homophone);
      expect(match.lastMove?.guess).toMatchObject({ isRight: true, reading });
    }
  });

  it("waits until both have read the explanation", () => {
    dig(0);
    guess(0, getReading(0));
    expect(() => dig(1)).toThrow(ConflictException);
    expect(() => markReady(match, ALICE, 1)).toThrow(ConflictException);
    expect(markReady(match, ALICE, 2)).toBe(false);
    expect(markReady(match, ALICE, 2)).toBe(false);
    expect(markReady(match, BOB, 2)).toBe(true);
    continueStones(match);
    expect(match).toMatchObject({ phase: "dig", turnId: BOB, revealed: [] });
    expect(() => markReady(match, BOB, 2)).toThrow(ConflictException);
  });
});

describe("when no stone is left", () => {
  it("each player has one last turn, then the rest opens for nobody", () => {
    digEverything();
    expect(match).toMatchObject({
      lastTurnsLeft: 2,
      turnId: BOB,
      phase: "dig",
    });
    guess(0, getReading(0));
    expect(getScore(BOB)).toBe(1);
    continueStones(match);
    expect(match).toMatchObject({ lastTurnsLeft: 1, turnId: ALICE });
    pass();
    expect(match).toMatchObject({ phase: "reveal", revealed: [1, 2] });
    expect(match.columns[1].openedById).toBeNull();
    expect(getScore(ALICE)).toBe(0);
    continueStones(match);
    expect(match.phase).toBe("final");
  });

  it("running out of time gives the last turn away", () => {
    digEverything();
    timeOutTurn(match);
    expect(match.lastMove).toEqual({
      playerId: BOB,
      turned: null,
      guess: null,
      timedOut: true,
    });
    timeOutTurn(match);
    expect(match.phase).toBe("reveal");
  });

  it("skips a last turn in which every column is shut", () => {
    for (const column of [0, 1]) {
      dig(column);
      guess(column, getReading(column));
      continueStones(match);
    }
    for (let count = 0; count < 4; count += 1) {
      dig(2);
      pass();
    }
    expect(match.turnId).toBe(ALICE);
    dig(2);
    guess(2, "ああああ");
    expect(match).toMatchObject({ turnId: BOB, lastTurnsLeft: 2 });
    pass();
    expect(match.phase).toBe("reveal");
    expect(match.columns[2].openedById).toBeNull();
  });
});

describe("the final round", () => {
  it("has three words for each, with one try for two points", () => {
    goToFinal();
    expect(match.phase).toBe("final");
    const [mine, theirs] = [ALICE, BOB].map((id) => match.finals.get(id)!);
    const all = [...mine, ...theirs].map(({ word }) => word.word);
    expect(new Set(all).size).toBe(6);

    const before = getScore(ALICE);
    const right = mine[0].word.readings.join("");
    const answer = (id: number, index: number, text: string) =>
      answerFinalWord(match, id, { index, answers: [text] }, nothing);
    answer(ALICE, 0, right);
    expect(getScore(ALICE)).toBe(before + 2);
    expect(() => answer(ALICE, 0, right)).toThrow(ConflictException);

    answer(ALICE, 1, "ああああ");
    expect(() => answer(ALICE, 1, mine[1].word.word)).toThrow(
      ConflictException,
    );
    answer(BOB, 0, right);
    expect(match.finals.get(BOB)![0].isRight).toBe(false);
    expect(getScore(ALICE)).toBe(before + 2);

    expect(isFinalDone(match)).toBe(false);
    answer(ALICE, 2, "ああああ");
    answer(BOB, 1, "ああああ");
    answer(BOB, 2, "ああああ");
    expect(isFinalDone(match)).toBe(true);
  });

  it("cannot be answered before it starts, or by a stranger", () => {
    const answer = { index: 0, answers: ["ああ"] };
    expect(() => answerFinalWord(match, ALICE, answer, nothing)).toThrow(
      ConflictException,
    );
    goToFinal();
    expect(() => answerFinalWord(match, 3, answer, nothing)).toThrow(
      ConflictException,
    );
    expect(() => dig(0)).toThrow(ConflictException);
  });
});

describe("what a player may see", () => {
  const view = (id = ALICE, isFinished = false): StonesState =>
    stonesStateSchema.strict().parse(toStonesView(match, id, isFinished));

  it("has no hidden reading, false stone or answer", () => {
    dig(0);
    const state = view();
    const text = JSON.stringify(state);
    match.columns.forEach((column, index) => {
      expect(state.columns[index].opened).toBeNull();
      expect(text).not.toContain(getReading(index));
      expect(text).not.toContain(column.word.vi);
      column.stones.forEach(({ reading, isDown }, at) => {
        expect(state.columns[index].stones[at].reading).toBe(
          isDown ? null : reading,
        );
      });
    });
    expect(state.finalWords).toEqual([]);
    expect(state.review).toBeNull();
    for (const { word } of [...match.finals.values()].flat()) {
      expect(text).not.toContain(word.word);
    }
    expect(Object.keys(state.columns[0]).sort()).toEqual([
      "blockedIds",
      "opened",
      "slots",
      "stones",
      "syllables",
      "tiles",
      "word",
    ]);
    expect(Object.keys(state.columns[0].stones[0]).sort()).toEqual([
      "kanji",
      "reading",
      "syllable",
    ]);
  });

  it("lets the tiles and marks spell every answer", () => {
    view().columns.forEach(({ slots, tiles }, index) => {
      expect(tiles).toHaveLength(10);
      const left = [...tiles];
      const { readings } = match.columns[index].word;
      readings.forEach((reading, side) => {
        let rest = reading;
        for (const mark of slots[side]) {
          const at = left
            .map((tile) => addKanaMark(tile, mark))
            .reduce(
              (best, kana, tile) =>
                rest.startsWith(kana) &&
                (best < 0 || kana.length > addKanaMark(left[best], mark).length)
                  ? tile
                  : best,
              -1,
            );
          expect(at).toBeGreaterThanOrEqual(0);
          rest = rest.slice(left[at].length);
          left.splice(at, 1);
        }
        expect(rest).toBe("");
      });
    });
  });

  it("explains a column once it is open", () => {
    dig(0);
    guess(0, getReading(0));
    const [{ opened, stones }, shut] = view(BOB).columns;
    expect(shut.opened).toBeNull();
    expect(opened).toMatchObject({
      byId: ALICE,
      points: 5,
      readings: match.columns[0].word.readings,
      vi: match.columns[0].word.vi,
    });
    expect(stones.every(({ reading }) => reading !== null)).toBe(true);
    const used = [...opened!.laws, opened!.falseLaw].map(({ stone }) => stone);
    expect([...used].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4]);
    expect(opened!.falseLaw.sound).not.toBe(opened!.falseLaw.expected);
  });

  it("explains 損失 with the laws of its stones", () => {
    const toIndex = (kanji: string) =>
      data.stones.findIndex((stone) => stone.kanji === kanji);
    const lock = data.words.findIndex(({ word }) => word === "損失");
    const [pack] = data.packs;
    match = startStones(players, ALICE, data, {
      ...pack,
      locks: [lock, pack.locks[1], pack.locks[2]],
      stones: [
        Array.from("三困神質太").map(toIndex),
        pack.stones[1],
        pack.stones[2],
      ],
    });
    const column = match.columns.findIndex(({ word }) => word.word === "損失");
    dig(column);
    guess(column, "そんしつ");
    const { opened, stones } = view().columns[column];
    const written = [...opened!.laws, opened!.falseLaw].map(
      ({ stone, viet, sound }) => `${stones[stone].kanji} ${viet}→${sound}`,
    );
    expect(written).toEqual([
      "三 t→s, sh, z, j",
      "困 ôn→on",
      "神 th→s, sh, z, j",
      "質 ât→itsu",
      "太 th→t",
    ]);
    expect(opened!.falseLaw.expected).toBe("s, sh, z, j");
  });

  it("keeps the final words of the partner and open answers secret", () => {
    goToFinal();
    const [mine, theirs] = [ALICE, BOB].map((id) => match.finals.get(id)!);
    const state = view();
    expect(state.finalWords.map(({ word }) => word)).toEqual(
      mine.map(({ word }) => word.word),
    );
    expect(state.finalWords.every(({ result }) => result === null)).toBe(true);
    for (const { word } of theirs) {
      expect(JSON.stringify(state)).not.toContain(word.word);
    }

    answerFinalWord(match, BOB, { index: 0, answers: ["ああ"] }, nothing);
    expect(view().partnerAnswered).toBe(1);
    expect(JSON.stringify(view())).not.toContain(theirs[0].word.word);

    answerFinalWord(match, ALICE, { index: 1, answers: ["ああ"] }, nothing);
    const [first, second] = view().finalWords;
    expect(first.result).toBeNull();
    expect(second.result).toMatchObject({
      given: "ああ",
      isRight: false,
      readings: mine[1].word.readings,
    });
  });

  it("is everything once the game is over", () => {
    expect(view(ALICE, true).review).toMatchObject({ finals: [] });
    goToFinal();
    const { review } = view(ALICE, true);
    expect(review?.columns).toHaveLength(3);
    expect(review?.finals).toHaveLength(6);
  });
});

describe("a simulated learner", () => {
  it("needs evidence at N5, and dares more at N1", () => {
    expect(thinkOfReading(match, ALICE, "N5", half)).toBeNull();
    dig(0);
    expect(thinkOfReading(match, ALICE, "N5", half)).toBeNull();
    for (const { stones, falseStone } of match.columns) {
      stones.forEach((stone, index) => {
        stone.isDown = index === falseStone;
      });
    }
    const guessed = thinkOfReading(match, ALICE, "N1", half)!;
    expect(guessed.reading).toBe(getReading(guessed.column));
    expect(thinkOfReading(match, ALICE, "N5", half)).not.toBeNull();
    const wrong = thinkOfReading(match, ALICE, "N5", () => 0.99)!;
    expect(wrong.reading).not.toBe(getReading(wrong.column));
  });

  it("makes mistakes that fit into the slots", () => {
    for (const word of data.words) {
      const wrong = misread(word, [false, true], Math.random);
      expect(wrong).not.toBe(word.readings.join(""));
      expect(wrong.endsWith(word.readings[1])).toBe(true);
      expect(wrong.normalize("NFC")).toMatch(/^[ぁ-ゖ]+$/);
    }
  });

  it("reads more final words at N1 than at N5", () => {
    const [word] = data.words;
    const right = word.readings.join("");
    const at = (value: number) => () => value;
    expect(readFinalWord(word, "N5", at(0.39))).toBe(right);
    expect(readFinalWord(word, "N5", at(0.41))).not.toBe(right);
    expect(readFinalWord(word, "N1", at(0.85))).toBe(right);
    expect(readFinalWord(word, "N1", at(0.87))).not.toBe(right);
  });

  it("only turns stones that are down, in a column it may open", () => {
    dig(0);
    guess(0, "ああああ");
    for (let count = 0; count < 50; count += 1) {
      const { column, stone } = chooseStone(match, ALICE)!;
      expect(column).not.toBe(0);
      expect(match.columns[column].stones[stone].isDown).toBe(true);
    }
  });
});

it("writes sounds the way a learner reads them", () => {
  expect(
    ["しん", "さん", "ちゅう", "ふく", "おん", "よう"].map(getStartSound),
  ).toEqual(["sh", "s", "ch", "f", "", "y"]);
  expect(["コーエン", "せーかい", " そん しつ。"].map(toReading)).toEqual([
    "こうえん",
    "せいかい",
    "そんしつ",
  ]);
});
