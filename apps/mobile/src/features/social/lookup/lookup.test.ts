import type { TextToken } from "@ie307/contracts";

import { getCharacterAt } from "./character-at";
import { findToken, getTokenText, toSentenceItems } from "./sentence-items";

const word = { phraseId: "word" } as TextToken["words"][number];

function toTokens(...texts: [text: string, isKnown?: boolean][]): TextToken[] {
  let end = 0;
  return texts.map(([text, isKnown = false]) => {
    const start = end;
    end += text.length;
    return {
      start,
      pieces: [{ text, reading: null }],
      words: isKnown ? [word] : [],
    };
  });
}

describe("getCharacterAt", () => {
  const lines = [
    { text: "毎日日本語を", x: 0, y: 0, width: 120, height: 24 },
    { text: "OK 勉強", x: 0, y: 24, width: 73, height: 24 },
  ];

  it("finds the character under a finger on any line", () => {
    expect(getCharacterAt(lines, 5, 10)).toBe(0);
    expect(getCharacterAt(lines, 50, 10)).toBe(2);
    expect(getCharacterAt(lines, 119, 23)).toBe(5);
    expect(getCharacterAt(lines, 3, 30)).toBe(6);
    expect(getCharacterAt(lines, 40, 30)).toBe(9);
    expect(getCharacterAt(lines, 70, 30)).toBe(10);
  });

  it("counts emoji as the two places they take in a text", () => {
    const emoji = [{ text: "😊本", x: 0, y: 0, width: 40, height: 24 }];
    expect(getCharacterAt(emoji, 30, 10)).toBe(2);
  });

  it("finds nothing next to the text", () => {
    expect(getCharacterAt(lines, 100, 30)).toBeNull();
    expect(getCharacterAt(lines, 10, 60)).toBeNull();
    expect(getCharacterAt([], 10, 10)).toBeNull();
  });
});

describe("toSentenceItems", () => {
  it("keeps punctuation with its word, and line breaks", () => {
    const tokens = toTokens(["本", true], ["。\nHi you "], ["ねこ", true]);
    expect(
      toSentenceItems(tokens).map((item) =>
        item.kind === "word"
          ? getTokenText(item.token) + item.tail
          : item.kind === "text"
            ? item.text
            : "\n",
      ),
    ).toEqual(["本。", "\n", "Hi", " you", " ", "ねこ"]);
  });
});

describe("findToken", () => {
  const tokens = toTokens(["Hi "], ["アオイ"], ["は"], ["学生", true], ["。"]);
  const find = (at: number) => {
    const token = findToken(tokens, at);
    return token && getTokenText(token);
  };

  it("takes the word that was tapped, even an unknown one", () => {
    expect(find(4)).toBe("アオイ");
    expect(find(8)).toBe("学生");
  });

  it("takes the nearest known word otherwise", () => {
    expect(find(0)).toBe("学生");
    expect(find(9)).toBe("学生");
    expect(findToken(toTokens(["Hello"]), 0)).toBeUndefined();
  });
});
