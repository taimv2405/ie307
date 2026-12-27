import { JLPT_LEVELS } from "@ie307/contracts";

import { useStudyProgressStore } from "@/lib/study/study-store";

import { getLevelStudyItemIds, STUDY_BY_LEVEL } from "./data";
import { filterPack } from "./filter-pack";

describe("JLPT study materials", () => {
  it("provides Kanji, Vocab, and Grammar with unique ids for every level N5-N1", () => {
    const ids = new Set<string>();
    for (const level of JLPT_LEVELS) {
      const pack = STUDY_BY_LEVEL[level];
      expect(pack.kanji.length).toBeGreaterThanOrEqual(4);
      expect(pack.vocab.length).toBeGreaterThanOrEqual(4);
      expect(pack.grammar.length).toBeGreaterThanOrEqual(4);

      for (const id of getLevelStudyItemIds(level)) {
        expect(ids.has(id)).toBe(false);
        ids.add(id);
      }
    }
  });

  it("finds kanji and words that are typed without accents", () => {
    const { kanji, vocab } = STUDY_BY_LEVEL.N5;
    const sun = kanji.find(({ character }) => character === "日")!;
    expect(sun.hanViet).toBe("NHẬT");

    expect(filterPack(STUDY_BY_LEVEL.N5, "nhat").kanji).toContain(sun);
    expect(filterPack(STUDY_BY_LEVEL.N5, "nhật").kanji).toContain(sun);
    expect(filterPack(STUDY_BY_LEVEL.N5, "nhát").kanji).not.toContain(sun);
    expect(filterPack(STUDY_BY_LEVEL.N5, " ").vocab).toBe(vocab);
  });

  it("tracks mastered study items cleanly", () => {
    useStudyProgressStore.setState({ learnedIds: [] });
    const { toggleLearned } = useStudyProgressStore.getState().actions;

    toggleLearned("s-n5-k01");
    expect(useStudyProgressStore.getState().learnedIds).toEqual(["s-n5-k01"]);

    toggleLearned("s-n5-k01");
    expect(useStudyProgressStore.getState().learnedIds).toEqual([]);
  });
});
