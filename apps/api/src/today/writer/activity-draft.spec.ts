import { describe, expect, it } from "vitest";
import { type ActivityDraft, readActivityDraft } from "./activity-draft.js";

type PhraseDraft = ActivityDraft["phrases"][number];

function phrase(changes: Partial<PhraseDraft> = {}): PhraseDraft {
  return {
    text: "just a trim",
    pronunciation: "/dʒʌst ə trɪm/",
    meaning: "chỉ tỉa bớt",
    usage: "Nói với thợ khi chỉ muốn cắt ngắn một chút.",
    grammarPattern: "Just + danh từ, please.",
    example: "[Just a trim], please.",
    exampleTranslation: "Tỉa bớt thôi nhé.",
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

const GOOD = [
  phrase({ text: "a" }),
  phrase({ text: "b" }),
  phrase({ text: "c" }),
];

describe("readActivityDraft", () => {
  it("splits the marked example and tidies the texts", () => {
    const read = readActivityDraft(
      draft([
        phrase({
          text: "  just  a trim ",
          grammarPattern: "[just] a + danh từ",
        }),
        ...GOOD,
      ]),
      "en",
    );
    expect(read?.phrases[0]).toMatchObject({
      text: "just a trim",
      grammarPattern: "just a + danh từ",
      exampleText: "Just a trim, please.",
      exampleSpans: [{ start: 0, end: 11 }],
    });
  });

  it("shows no brackets, which only mark the phrase in the example", () => {
    const read = readActivityDraft(
      draft([
        phrase({
          text: "[just a trim]",
          meaning: "[chỉ tỉa bớt]",
          usage: "Nói [với thợ].",
          exampleTranslation: "[Tỉa bớt] thôi nhé.",
        }),
        ...GOOD,
      ]),
      "en",
    );
    expect(read?.phrases[0]).toMatchObject({
      text: "just a trim",
      meaning: "chỉ tỉa bớt",
      usage: "Nói với thợ.",
      exampleTranslation: "Tỉa bớt thôi nhé.",
    });
  });

  it.each([
    ["a mark that never ends", { example: "[Just a] [trim, please." }],
    ["no meaning", { meaning: " " }],
    ["no marked phrase", { example: "Just a trim, please." }],
    ["an empty mark", { example: "Just a trim[], please." }],
    ["a text that runs on", { usage: "x".repeat(201) }],
    ["Vietnamese in the example", { example: "Hôm nay [just a trim] nhé." }],
    ["foreign letters in the example", { example: "[Just a trim] お願い." }],
    ["foreign letters in the phrase", { text: "just a ตัด" }],
    ["foreign letters in the meaning", { meaning: "bầu\u0E2D\u0E32 vui" }],
  ])("drops an English phrase with %s", (_, changes) => {
    const read = readActivityDraft(draft([phrase(changes), ...GOOD]), "en");
    expect(read?.phrases.map(({ text }) => text)).toEqual(["a", "b", "c"]);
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
    const japanese = phrase({
      text: "短くして",
      pronunciation: "みじかくして",
      example: "もっと[短くして]ください。",
      ...changes,
    });
    const others = ["あ", "い", "う"].map((text) =>
      phrase({ text, pronunciation: null, example: `[${text}]です。` }),
    );
    const read = readActivityDraft(draft([japanese, ...others]), "ja");
    expect(read?.phrases).toHaveLength(isKept ? 4 : 3);
  });

  it("gives up when too few different phrases are left", () => {
    for (const unusable of [
      draft([]),
      draft([GOOD[0], GOOD[0], GOOD[1]]),
      draft(GOOD, { title: " " }),
    ]) {
      expect(readActivityDraft(unusable, "en")).toBeNull();
    }
  });

  it.each([
    ["💇‍♀️", "💇‍♀️"],
    ["✂️", "✂️"],
    ["💇💈", "✨"],
    ["haircut", "✨"],
    ["", "✨"],
  ])("reads the emoji %j as %s", (emoji, expected) => {
    const read = readActivityDraft(draft(GOOD, { emoji }), "en");
    expect(read?.emoji).toBe(expected);
  });
});
