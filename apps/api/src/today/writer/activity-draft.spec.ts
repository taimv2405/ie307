import { describe, expect, it } from "vitest";
import { type ActivityDraft, readActivityDraft } from "./activity-draft.js";

type PhraseDraft = ActivityDraft["phrases"][number];

function phrase(changes: Partial<PhraseDraft> = {}): PhraseDraft {
  return {
    text: "短くして",
    pronunciation: "みじかくして",
    meaning: "cắt ngắn hơn",
    usage: "Nói với thợ khi muốn cắt ngắn hơn một chút.",
    grammarPattern: "もっと + tính từ + してください",
    example: "もっと[短くして]ください。",
    exampleTranslation: "Cắt ngắn hơn chút nữa nhé.",
    ...changes,
  };
}

function draft(
  phrases: PhraseDraft[],
  changes: Partial<ActivityDraft> = {},
): ActivityDraft {
  return {
    isActivity: true,
    title: "Cắt tóc",
    emoji: "💇",
    phrases,
    ...changes,
  };
}

const GOOD = ["あ", "い", "う"].map((text) =>
  phrase({ text, pronunciation: null, example: `[${text}]です。` }),
);

describe("readActivityDraft", () => {
  it("splits the marked example and tidies the texts", () => {
    const read = readActivityDraft(
      draft([
        phrase({
          text: "  短く  して ",
          grammarPattern: "[短く] + してください",
        }),
        ...GOOD,
      ]),
      "ja",
    );
    expect(read?.phrases[0]).toMatchObject({
      text: "短く して",
      grammarPattern: "短く + してください",
      exampleText: "もっと短くしてください。",
      exampleSpans: [{ start: 3, end: 7 }],
    });
  });

  it.each([
    ["no meaning", { meaning: " " }],
    ["no marked phrase", { example: "もっと短くしてください。" }],
    ["an empty mark", { example: "もっと短く[]してください。" }],
    ["a text that runs on", { usage: "x".repeat(201) }],
    ["foreign letters in the meaning", { meaning: "bầu\u0E2D\u0E32 vui" }],
  ])("drops a phrase with %s", (_, changes) => {
    const read = readActivityDraft(draft([phrase(changes), ...GOOD]), "ja");
    expect(read?.phrases.map(({ text }) => text)).toEqual(["あ", "い", "う"]);
  });

  it.each([
    ["is fine", {}, true],
    ["has one Latin word", { example: "これで[短くして]OKです。" }, true],
    ["is all kana", { text: "おまかせします", pronunciation: null }, true],
    ["has no reading", { pronunciation: null }, false],
    ["has kanji in its reading", { pronunciation: "短くして" }, false],
    ["is in romaji", { example: "motto [mijikaku shite] kudasai." }, false],
    ["is half Vietnamese", { example: "Hôm nay [短くして]ください。" }, false],
  ])("a Japanese phrase that %s", (_, changes, isKept) => {
    const read = readActivityDraft(draft([phrase(changes), ...GOOD]), "ja");
    expect(read?.phrases).toHaveLength(isKept ? 4 : 3);
  });

  it("gives up when too few different phrases are left", () => {
    for (const unusable of [
      draft([]),
      draft([GOOD[0], GOOD[0], GOOD[1]]),
      draft(GOOD, { title: " " }),
    ]) {
      expect(readActivityDraft(unusable, "ja")).toBeNull();
    }
  });

  it.each([
    ["💇‍♀️", "💇‍♀️"],
    ["✂️", "✂️"],
    ["💇💈", "✨"],
    ["haircut", "✨"],
    ["", "✨"],
  ])("reads the emoji %j as %s", (emoji, expected) => {
    const read = readActivityDraft(draft(GOOD, { emoji }), "ja");
    expect(read?.emoji).toBe(expected);
  });
});
