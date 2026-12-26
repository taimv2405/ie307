import { kanaNameSchema, sealTextSchema } from "@ie307/contracts";

import { suggestSigns } from "./name-signs";
import { toKatakanaName } from "./to-katakana";

describe("toKatakanaName", () => {
  it.each([
    ["Trần Thiên Phú", "チャン・ティエン・フー"],
    ["Nguyễn Minh Anh", "グエン・ミン・アイン"],
    ["Võ Minh Tài", "ヴォー・ミン・タイ"],
    ["Lê Quốc Bảo", "レ・クオック・バオ"],
    ["Phạm Thu Hà", "ファム・トゥー・ハー"],
    ["Đặng Ngọc Linh", "ダン・ゴック・リン"],
    ["Hoàng Đức Huy", "ホアン・ドゥック・フイ"],
    ["Bùi Khánh Giang", "ブイ・カイン・ザン"],
    ["Đỗ Xuân Bách", "ドー・スアン・バイック"],
    ["Lý Gia Kiệt", "リー・ザー・キエット"],
    ["Ken", "ケン"],
    ["Mei Lin", "メイ・リン"],
    ["Sora Takahashi (ソラ)", "ソラ"],
    ["さくら", "サクラ"],
    ["Web Check", "ウェブ・チェク"],
    ["John Smith", "ジョン・スミス"],
    ["David Miller", "ダヴィド・ミレル"],
  ])("writes %s as %s", (name, kana) => {
    expect(toKatakanaName(name)).toBe(kana);
    expect(kanaNameSchema.safeParse(kana).success).toBe(true);
  });

  it("keeps the given name of a long one", () => {
    const kana = toKatakanaName("Nguyễn Phước Quỳnh Trương Phương Khánh");
    expect(kana.length).toBeLessThanOrEqual(20);
    expect(kana.endsWith("カイン")).toBe(true);
  });

  it("has nothing for a name it cannot read", () => {
    expect(toKatakanaName("김민준 123")).toBe("");
  });
});

describe("suggestSigns", () => {
  it("starts with the given name", () => {
    expect(suggestSigns("Trần Thiên Phú")).toEqual(["富", "天", "千", "陳"]);
  });

  it("only offers what fits a seal", () => {
    for (const sign of suggestSigns("Nguyễn Hoàng Ngọc Minh Anh")) {
      expect(sealTextSchema.safeParse(sign).success).toBe(true);
    }
  });

  it("offers nothing for other names", () => {
    expect(suggestSigns("John Smith")).toEqual([]);
  });
});
