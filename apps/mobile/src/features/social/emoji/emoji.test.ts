import { toSearchText } from "@/lib/search-text";

import {
  EMOJI_BY_CATEGORY,
  EMOJI_CATEGORIES,
  findEmoji,
  isJumboEmoji,
  searchEmoji,
} from "./emoji";

function find(query: string) {
  return searchEmoji(query).map(({ emoji }) => emoji);
}

describe("emoji data", () => {
  it("has every category, with stickers", () => {
    for (const category of EMOJI_CATEGORIES) {
      expect(EMOJI_BY_CATEGORY[category].length).toBeGreaterThan(50);
    }
    expect(findEmoji("🎉")?.stickerId).toBe("1f389");
  });
});

describe("searchEmoji", () => {
  it("understands English, Vietnamese without accents, and Japanese", () => {
    expect(find("cat")).toContain("🐱");
    expect(find("meo")).toContain("🐱");
    expect(find("猫")).toContain("🐱");
  });

  it("puts whole words first", () => {
    const results = searchEmoji("cat");
    const firstPartial = results.findIndex(
      // "Cát" (sand) counts as well, because accents are ignored.
      ({ keywords }) => !toSearchText(keywords).split(" ").includes("cat"),
    );
    const catFace = results.findIndex(({ emoji }) => emoji === "🐱");
    expect(catFace).toBeLessThan(firstPartial);
  });

  it("finds nothing for an empty or unknown word", () => {
    expect(find(" ")).toEqual([]);
    expect(find("qwxyz")).toEqual([]);
  });
});

describe("isJumboEmoji", () => {
  it("is only for messages of a few emoji", () => {
    expect(isJumboEmoji("🎉")).toBe(true);
    expect(isJumboEmoji("❤️ 👍🏽")).toBe(true);
    expect(isJumboEmoji("すごい🎉")).toBe(false);
    expect(isJumboEmoji("12")).toBe(false);
    expect(isJumboEmoji("🎉🎉🎉🎉🎉🎉🎉🎉")).toBe(false);
  });
});
