import {
  getBehindLine,
  getMaryLine,
  judgeWhisper,
  MARY_HAUNTINGS,
  MARY_PLACE_IDS,
  MARY_PLACES,
  toReading,
} from "@ie307/contracts";
import { describe, expect, it } from "vitest";

const judge = (text: string, place = "policeBox" as const) =>
  judgeWhisper([text], place, "ghost");

describe("the lines", () => {
  it("name the place, in kanji and in kana", () => {
    expect(getMaryLine("ghost", "policeBox")).toMatchObject({
      text: "もしもし、私メリー。今、交番にいるの。",
      reading: "もしもし、わたしメリー。いま、こうばんにいるの。",
      romaji: "Moshi moshi, watashi Merī. Ima, kōban ni iru no.",
    });
    expect(getMaryLine("cat", "policeBox").text).toBe(
      "もしもし、タマだよ。今、交番にいるにゃ。",
    );
    expect(getBehindLine("ghost").text).toBe(
      "もしもし、私メリー。今、あなたの後ろにいるの。",
    );
  });

  it("are accepted for every place, as written and as read", () => {
    for (const haunting of MARY_HAUNTINGS) {
      for (const id of MARY_PLACE_IDS) {
        const { text, reading } = getMaryLine(haunting, id);
        expect(judgeWhisper([text], id, haunting), text).toBe("fits");
        expect(judgeWhisper([reading], id, haunting), reading).toBe("fits");
      }
    }
  });

  it("never fit another place", () => {
    for (const said of MARY_PLACE_IDS) {
      const { text } = getMaryLine("ghost", said);
      const fitting = MARY_PLACE_IDS.filter(
        (id) => judgeWhisper([text], id, "ghost") === "fits",
      );
      expect(fitting).toEqual([said]);
    }
  });

  it("have readings in kana only", () => {
    for (const { parts } of Object.values(MARY_PLACES)) {
      expect(toReading(parts)).toMatch(/^[ぁ-ゖァ-ヺー]+$/);
    }
  });
});

describe("what recognizers make of it", () => {
  it.each([
    "もしもし私メリー今交番にいるの",
    "私メリー 今交番にいるの",
    "もしもし 私メアリー 今 こうばんに居るの",
    "もしもしわたしメリーいまこうばんにいるの",
    "もしもし私 mary 今交番にいるの",
    "もしもし 私 メリーさん 今 交番にいるの",
    "もしもし私メリー今交番にいる",
    "もしもし私メリー今交番いるの",
    "もしもし私メリー交番にいるの",
    "もしもしメリー今交番にいるの",
    "もしもし、私メリー。今、交番にいるのよ！",
  ])("accepts %s", (text) => {
    expect(judge(text)).toBe("fits");
  });

  it("looks at every alternative", () => {
    expect(
      judgeWhisper(
        ["もしもし私メリー今幸番にいるの", "もしもし私メリー今交番にいるの"],
        "policeBox",
        "ghost",
      ),
    ).toBe("fits");
  });

  it.each([
    "もしもしタマだよ今交番にいるにゃ",
    "玉だよ今交番にいるにゃん",
    "もしもし たまだよ いま こうばんに いるな",
  ])("accepts %s from the cat", (text) => {
    expect(judgeWhisper([text], "policeBox", "cat")).toBe("fits");
    expect(judge(text)).not.toBe("fits");
  });
});

describe("anything else", () => {
  it.each([
    ["もしもし私メリー今交番にいるのばか", "notWhole"],
    ["もしもし私ばか今交番にいるの", "notWhole"],
    ["お前はばか今交番にいるの", "notWhole"],
    ["交番", "notWhole"],
    ["交番にいる", "notWhole"],
    ["もしもし私メリー今交番", "notWhole"],
    ["もしもし私メリー今公園にいるの", "noPlace"],
    ["もしもし私メリー今にいるの", "noPlace"],
    ["死ね", "noPlace"],
    ["", "noPlace"],
  ])("is refused: %s", (text, verdict) => {
    expect(judge(text)).toBe(verdict);
  });
});
