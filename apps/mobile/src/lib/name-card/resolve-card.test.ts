import { DEFAULT_NAME_CARD, type ProfileLook } from "@ie307/contracts";

import {
  getKanaName,
  getNameCard,
  getPaper,
  getSealText,
  toKanaLines,
} from "./resolve-card";

const LOOK: ProfileLook = {
  picture: "photo",
  drawing: null,
  frame: null,
  cover: null,
  card: null,
  season: null,
};

const COVER: ProfileLook["cover"] = {
  style: "landscape",
  seed: "hill",
  parts: {},
  colors: {},
};

describe("getNameCard", () => {
  it("gives everybody a card", () => {
    expect(getNameCard(null)).toEqual(DEFAULT_NAME_CARD);
    expect(getNameCard(LOOK)).toEqual(DEFAULT_NAME_CARD);
  });

  it("prints the cover that was picked before there were cards", () => {
    const look = { ...LOOK, cover: COVER };
    expect(getNameCard(look).paper).toBe("cover");
    expect(getPaper(look)).toBe("cover");
  });

  it("keeps the learner's own card over an old cover", () => {
    const card = { ...DEFAULT_NAME_CARD, paper: "ai" as const };
    expect(getPaper({ ...LOOK, cover: COVER, card })).toBe("ai");
  });

  it("falls back to plain paper when the art is gone", () => {
    const card = { ...DEFAULT_NAME_CARD, paper: "cover" as const };
    expect(getPaper({ ...LOOK, card })).toBe("washi");
  });
});

describe("the name and its seal", () => {
  it("reads the name until the learner writes it", () => {
    expect(getKanaName(DEFAULT_NAME_CARD, "Lan")).toBe("ラン");
    expect(getKanaName({ ...DEFAULT_NAME_CARD, kana: "らん" }, "Lan")).toBe(
      "らん",
    );
  });

  it("carves the learner's own sign, then a fitting one", () => {
    const seal = { ...DEFAULT_NAME_CARD.seal, text: "山" };
    expect(getSealText({ ...DEFAULT_NAME_CARD, seal }, "Phú")).toBe("山");
    expect(getSealText(DEFAULT_NAME_CARD, "Trần Thiên Phú")).toBe("富");
    expect(getSealText(DEFAULT_NAME_CARD, "John Smith")).toBe("ス");
    expect(getSealText(DEFAULT_NAME_CARD, "김민준")).toBe("印");
  });
});

describe("toKanaLines", () => {
  it("only breaks a long name between words", () => {
    expect(toKanaLines("ケン・モリ")).toEqual(["ケン・モリ"]);
    expect(toKanaLines("ナカムラ アオイ")).toEqual(["ナカムラ", "アオイ"]);
    expect(toKanaLines("チャン・ティエン・フー")).toEqual([
      "チャン",
      "ティエン・フー",
    ]);
    expect(toKanaLines("ディエンビエンフー")).toEqual(["ディエンビエンフー"]);
  });
});
