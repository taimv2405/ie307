import {
  type GamePlayer,
  getShiritoriEnd,
  getShiritoriStart,
} from "@ie307/contracts";
import { beforeAll, describe, expect, it } from "vitest";
import {
  type Noun,
  NounDictionary,
  type NounSource,
} from "./noun-dictionary.js";
import {
  getHint,
  getShiritoriResult,
  loseLife,
  MAX_WORDS,
  sayWord,
  type ShiritoriMatch,
  thinkOfWord,
} from "./shiritori.js";

const ME = 1;
const PARTNER = 2;
let dictionary: NounSource;

beforeAll(async () => {
  dictionary = await new NounDictionary().load();
}, 30_000);

function createMatch(nextKana: string): ShiritoriMatch {
  const player: Omit<GamePlayer, "id"> = {
    level: "N5",
    score: 0,
    lives: 3,
    hints: 3,
  };
  return {
    players: [
      { ...player, id: ME },
      { ...player, id: PARTNER },
    ],
    state: { turnId: ME, nextKana, words: [], lastMiss: null },
  };
}

describe("kana between two words", () => {
  it.each([
    ["ねこ", "こ"],
    ["でんしゃ", "や"],
    ["コーヒー", "ひ"],
    ["はなぢ", "じ"],
    ["ペン", "ん"],
  ])("%s goes on with %s", (reading, kana) => {
    expect(getShiritoriEnd(reading)).toBe(kana);
  });

  it("starts katakana words with the same kana as hiragana ones", () => {
    expect(getShiritoriStart("パソコン")).toBe("ぱ");
  });
});

describe("dictionary", () => {
  it("finds a noun by kanji, hiragana and katakana", () => {
    expect(dictionary.find("猫")[0]).toMatchObject({
      word: "猫",
      reading: "ねこ",
      meaning: "cat",
    });
    expect(dictionary.find("ねこ")[0].word).toBe("猫");
    expect(dictionary.find("コーヒー")[0].meaning).toBe("coffee");
    expect(dictionary.find(" 林檎。")[0].reading).toBe("りんご");
  });

  it("does not know verbs, made-up words or parts of words", () => {
    expect(dictionary.find("食べる")).toEqual([]);
    expect(dictionary.find("ぬぬぬぬ")).toEqual([]);
    expect(dictionary.find("")).toEqual([]);
  });

  it("only suggests common words that keep the game going", () => {
    const words = dictionary.getCommon("さ");
    expect(words.length).toBeGreaterThan(100);
    for (const { reading } of words) {
      expect(getShiritoriStart(reading)).toBe("さ");
      expect(getShiritoriEnd(reading)).not.toBe("ん");
    }
  });
});

describe("a turn", () => {
  it("takes a word and passes the turn on", () => {
    const match = createMatch("ね");
    expect(sayWord(match, ME, ["猫"], dictionary)).toEqual({
      problem: null,
      word: "猫",
    });
    expect(match.state).toMatchObject({ turnId: PARTNER, nextKana: "こ" });
    expect(match.players[0].score).toBe(1);
  });

  it("tells what is wrong without ending the turn", () => {
    const match = createMatch("ね");
    const say = (word: string) =>
      sayWord(match, ME, [word], dictionary).problem;
    expect(say("犬")).toBe("wrongStart");
    expect(say("ねねねね")).toBe("unknown");
    expect(say("ね")).toBe("tooShort");
    expect(match.state.turnId).toBe(ME);
    expect(sayWord(match, PARTNER, ["猫"], dictionary).problem).toBe(
      "notYourTurn",
    );
  });

  it("refuses a word that was said before, however it is written", () => {
    const match = createMatch("ね");
    sayWord(match, ME, ["猫"], dictionary);
    match.state.turnId = PARTNER;
    match.state.nextKana = "ね";
    expect(sayWord(match, PARTNER, ["ネコ"], dictionary).problem).toBe("used");
  });

  it("looks for a fitting word in everything that may have been heard", () => {
    const match = createMatch("ね");
    const heard = ["寝込んだ", "ペン", "猫"];
    expect(sayWord(match, ME, heard, dictionary).word).toBe("猫");
  });

  it("costs a life to say a word that ends in ん", () => {
    const match = createMatch("み");
    sayWord(match, ME, ["みかん"], dictionary);
    expect(match.players[0]).toMatchObject({ lives: 2, score: 0 });
    expect(match.state).toMatchObject({
      turnId: PARTNER,
      nextKana: "み",
      lastMiss: { playerId: ME, reason: "endsWithN" },
    });
  });

  it("draws another kana once both have missed the same one", () => {
    const match = createMatch("ぬ");
    loseLife(match, "timeout");
    expect(match.state.nextKana).toBe("ぬ");
    loseLife(match, "passed");
    expect(match.state.nextKana).not.toBe("ぬ");
  });
});

describe("the end", () => {
  it("comes when someone has no lives left", () => {
    const match = createMatch("ね");
    expect(getShiritoriResult(match)).toBeNull();
    match.players[0].lives = 0;
    expect(getShiritoriResult(match)).toBe(PARTNER);
  });

  it("compares lives after a long game", () => {
    const match = createMatch("ね");
    match.state.words = Array.from({ length: MAX_WORDS }, () => ({
      playerId: ME,
      word: "猫",
      reading: "ねこ",
      meaning: "cat",
    }));
    expect(getShiritoriResult(match)).toBe("draw");
    match.players[1].lives = 1;
    expect(getShiritoriResult(match)).toBe(ME);
  });
});

describe("help and simulated learners", () => {
  it("hides all but the first kana of a hint", () => {
    const { state } = createMatch("さ");
    const hint = getHint(state, dictionary)!;
    expect(hint.pattern).toMatch(/^[さサ]◯+$/);
    expect(hint.meaning).not.toBe("");
  });

  it("answers with a word that the rules accept, or gives up", () => {
    for (const kana of "あかさたなはまやゆよらりわ") {
      const match = createMatch(kana);
      const noun = thinkOfWord(
        match.state,
        "N3",
        dictionary,
        () => 0.5,
      ) as Noun;
      expect(sayWord(match, ME, [noun.reading], dictionary).problem).toBeNull();
      expect(match.players[0].score).toBe(1);
    }
    const { state } = createMatch("さ");
    expect(thinkOfWord(state, "N5", dictionary, () => 0)).toBeNull();
  });
});
