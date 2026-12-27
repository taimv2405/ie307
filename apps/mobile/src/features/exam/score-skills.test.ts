import type { JlptSection } from "@ie307/contracts";

import { findBestScore, findWeakestSkill, scoreSkills } from "./score-skills";

const SECTIONS: Record<string, JlptSection> = {
  v1: "vocab",
  v2: "vocab",
  g1: "grammar",
};

describe("scoreSkills", () => {
  it("counts by skill and leaves out unknown questions and empty skills", () => {
    expect(
      scoreSkills(["v1", "other-level"], ["v2", "g1"], (id) => SECTIONS[id]),
    ).toEqual([
      { section: "vocab", correct: 1, total: 2 },
      { section: "grammar", correct: 0, total: 1 },
    ]);
  });
});

describe("findBestScore", () => {
  it("leaves out rounds of old mistakes", () => {
    expect(
      findBestScore([
        { mode: "mistakes", percentage: 100 },
        { mode: "mock", percentage: 40 },
        { mode: "vocab", percentage: 60 },
      ]),
    ).toBe(60);
  });

  it("has no score before the first exam", () => {
    expect(findBestScore([])).toBeNull();
    expect(findBestScore([{ mode: "mistakes", percentage: 100 }])).toBeNull();
  });
});

describe("findWeakestSkill", () => {
  it("picks the lowest score", () => {
    expect(
      findWeakestSkill([
        { section: "vocab", correct: 8, total: 10 },
        { section: "reading", correct: 1, total: 4 },
        { section: "listening", correct: 3, total: 5 },
      ]),
    ).toBe("reading");
  });

  it("says nothing without enough answers or a skill that did better", () => {
    expect(
      findWeakestSkill([
        { section: "vocab", correct: 8, total: 10 },
        { section: "reading", correct: 0, total: 2 },
      ]),
    ).toBeUndefined();
    expect(
      findWeakestSkill([
        { section: "vocab", correct: 4, total: 4 },
        { section: "reading", correct: 5, total: 5 },
      ]),
    ).toBeUndefined();
  });
});
