import { buildPack, PACK_SIZE } from "./build-pack";
import type { ActivityPhrase } from "./types";

const phrases = ["a", "b", "c", "d", "e"].map((id): ActivityPhrase => ({
  id,
  activityId: "coffee",
  text: id,
  pronunciation: null,
  meaning: id,
  usage: id,
  grammarPattern: id,
  example: { text: id, translation: id, spans: [] },
}));

function getIds(learning: string[], used: string[]) {
  return buildPack(phrases, {
    learningPhraseIds: new Set(learning),
    usedPhraseIds: new Set(used),
  }).map(({ id }) => id);
}

describe("buildPack", () => {
  it("keeps the pack small", () => {
    expect(getIds([], [])).toHaveLength(PACK_SIZE);
  });

  it("puts phrases that are still being learned first", () => {
    expect(getIds(["e"], [])).toEqual(["e", "a", "b", "c"]);
  });

  it("moves phrases already used to the end, even those being learned", () => {
    expect(getIds(["a", "b"], ["a"])).toEqual(["b", "c", "d", "e"]);
  });
});
