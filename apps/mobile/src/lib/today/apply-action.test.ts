import type { TodayAction, TodayState } from "@ie307/contracts";

import { applyAction, EMPTY_TODAY } from "./apply-action";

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
const newCard = (phraseId: string) => ({
  phraseId,
  status: "new",
  stage: 0,
  dueOn: TODAY,
  learnedOn: null,
});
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
    expect(apply([save, save]).cards).toEqual([newCard("a")]);
  });

  it("removes a card, reviewed or not", () => {
    expect(apply([save, unsave]).cards).toEqual([]);
    const state = apply([save, reviewA, unsave]);
    expect(state.cards).toEqual([]);
    expect(state.streak).toEqual({ days: 1, lastDate: TODAY });
  });

  it("can be marked as known and learned again", () => {
    const known: TodayAction = {
      type: "markKnown",
      phraseId: "a",
      date: TODAY,
    };
    const relearn: TodayAction = {
      type: "relearn",
      phraseId: "a",
      date: TODAY,
    };
    expect(apply([save, known]).cards).toEqual([
      { ...newCard("a"), status: "known", stage: 6, dueOn: "2027-02-21" },
    ]);
    expect(apply([save, known, relearn]).cards).toEqual([newCard("a")]);
  });
});

describe("plans", () => {
  it("adds a pack once, with a card due today for each phrase", () => {
    const state = apply([addCoffee, addCoffee]);
    expect(state.plans).toHaveLength(1);
    expect(state.cards).toEqual([newCard("b"), newCard("a")]);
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
  it.each([
    ["hard", 1, "2026-12-24"],
    ["good", 2, "2026-12-26"],
  ] as const)("shows when a %s word comes back", (rating, stage, dueOn) => {
    const card = apply([addCoffee, { ...reviewA, rating }]).cards.at(-1);
    expect(card).toEqual({
      phraseId: "a",
      status: "learning",
      stage,
      dueOn,
      learnedOn: TODAY,
    });
  });

  it("reads what an older version saved without a stage", () => {
    const old = { phraseId: "a", status: "known", dueOn: TODAY } as const;
    const [card] = apply([reviewA], { ...EMPTY_TODAY, cards: [old] }).cards;
    expect(card).toMatchObject({ status: "known", stage: 5 });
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
