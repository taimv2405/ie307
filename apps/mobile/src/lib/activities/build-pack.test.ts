import { LEARNING_LANGUAGES } from "@/lib/learning/types";

import { buildPack, PACK_SIZE } from "./build-pack";
import { getActivityPhrases, getPhrasesByIds } from "./phrases";
import { ACTIVITY_IDS } from "./types";

const phrases = getActivityPhrases("en", "coffee");
const NONE: ReadonlySet<string> = new Set();

describe("buildPack", () => {
  it("puts collected words first and keeps the pack small", () => {
    const pack = buildPack(phrases, {
      collectedHeadwords: new Set(["refill"]),
      usedPhraseIds: NONE,
    });
    expect(pack).toHaveLength(PACK_SIZE);
    expect(pack[0].text).toBe("refill");
  });

  it("moves phrases already used to the end, even collected ones", () => {
    const refill = phrases.find((phrase) => phrase.text === "refill")!;
    const pack = buildPack(phrases, {
      collectedHeadwords: new Set(["refill"]),
      usedPhraseIds: new Set([refill.id]),
    });
    expect(pack).not.toContain(refill);
  });
});

describe("ready-made phrases", () => {
  const all = LEARNING_LANGUAGES.flatMap((language) =>
    ACTIVITY_IDS.map((activityId) => ({
      name: `${language} ${activityId}`,
      items: getActivityPhrases(language, activityId),
    })),
  );

  it.each(all)("$name fills a pack and marks every example", ({ items }) => {
    expect(items.length).toBeGreaterThanOrEqual(PACK_SIZE);
    for (const { example } of items) {
      expect(example.spans.length).toBeGreaterThan(0);
      expect(example.text).not.toMatch(/[[\]]/);
    }
  });

  it("gives every phrase its own id", () => {
    const ids = all.flatMap(({ items }) => items.map((phrase) => phrase.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(getPhrasesByIds([...ids, "en:coffee:gone"])).toHaveLength(
      ids.length,
    );
  });
});
