import type { TodayAction, TodayState } from "@ie307/contracts";

import { applyAction, combineStreaks, EMPTY_TODAY } from "./apply-action";

const TODAY = "2026-12-23";

function apply(actions: TodayAction[], state: TodayState = EMPTY_TODAY) {
  return actions.reduce(applyAction, state);
}

const addCoffee: TodayAction = {
  type: "addPlan",
  date: TODAY,
  activityId: "coffee",
  phraseIds: ["a", "b"],
};
const reviewA: TodayAction = {
  type: "review",
  phraseId: "a",
  rating: "good",
  date: TODAY,
};

describe("saved words", () => {
  const save: TodayAction = { type: "saveWord", phraseId: "a", date: TODAY };
  const unsave: TodayAction = { type: "unsaveWord", phraseId: "a" };

  it("adds one card, due today", () => {
    expect(apply([save, save]).cards).toEqual([
      { phraseId: "a", status: "new", dueOn: TODAY },
    ]);
  });

  it("takes back the card until it was reviewed", () => {
    expect(apply([save, unsave]).cards).toEqual([]);
    expect(apply([save, reviewA, unsave]).cards).toHaveLength(1);
  });
});

describe("plans", () => {
  it("adds a pack once, with a card due today for each phrase", () => {
    const state = apply([addCoffee, addCoffee]);
    expect(state.plans).toHaveLength(1);
    expect(state.cards).toEqual([
      { phraseId: "a", status: "new", dueOn: TODAY },
      { phraseId: "b", status: "new", dueOn: TODAY },
    ]);
  });

  it("takes back only the cards nobody reviewed or needs", () => {
    const state = apply([
      addCoffee,
      { ...addCoffee, activityId: "drinks", phraseIds: ["b", "c"] },
      reviewA,
      { type: "removePlan", date: TODAY, activityId: "drinks" },
    ]);
    expect(state.cards.map(({ phraseId }) => phraseId).sort()).toEqual([
      "a",
      "b",
    ]);
    const empty = apply(
      [{ type: "removePlan", date: TODAY, activityId: "coffee" }],
      state,
    );
    expect(empty.cards.map(({ phraseId }) => phraseId)).toEqual(["a"]);
  });

  it("closes the days before today", () => {
    const state = apply([
      { ...addCoffee, date: "2026-12-22" },
      addCoffee,
      { type: "closePlans", before: TODAY },
    ]);
    expect(state.plans.map(({ date }) => date)).toEqual([TODAY]);
  });
});

it("marks and unmarks a phrase as used", () => {
  const mark = (used: boolean): TodayAction => ({
    type: "setUsed",
    phraseId: "a",
    used,
    date: TODAY,
  });
  expect(apply([mark(true), mark(true)]).usedPhraseIds).toEqual(["a"]);
  expect(apply([mark(true), mark(false)]).usedPhraseIds).toEqual([]);
});

describe("reviews", () => {
  it("takes the card off today's list", () => {
    const [card] = apply([addCoffee, reviewA]).cards;
    expect(card).toEqual({
      phraseId: "a",
      status: "learning",
      dueOn: "2026-12-24",
    });
  });

  it.each([
    [
      { days: 0, lastDate: null },
      { days: 1, lastDate: TODAY },
    ],
    [
      { days: 4, lastDate: "2026-12-22" },
      { days: 5, lastDate: TODAY },
    ],
    [
      { days: 4, lastDate: "2026-12-20" },
      { days: 1, lastDate: TODAY },
    ],
    [
      { days: 4, lastDate: TODAY },
      { days: 4, lastDate: TODAY },
    ],
  ])("turns the streak %j into %j", (streak, expected) => {
    expect(apply([reviewA], { ...EMPTY_TODAY, streak }).streak).toEqual(
      expected,
    );
  });
});

describe("streak across languages", () => {
  function account(days: number, lastDate: string, unsentReviews: string[]) {
    return {
      state: { ...EMPTY_TODAY, streak: { days, lastDate } },
      pending: unsentReviews.map((date) => ({ ...reviewA, date })),
    };
  }

  it("counts unsent reviews of every language in order", () => {
    expect(
      combineStreaks([
        account(5, "2026-12-23", ["2026-12-25"]),
        account(5, "2026-12-23", ["2026-12-24"]),
      ]),
    ).toEqual({ days: 7, lastDate: "2026-12-25" });
  });

  it("starts from the newest answer of the server", () => {
    expect(
      combineStreaks([
        account(6, "2026-12-25", []),
        account(5, "2026-12-24", []),
      ]),
    ).toEqual({ days: 6, lastDate: "2026-12-25" });
  });
});
