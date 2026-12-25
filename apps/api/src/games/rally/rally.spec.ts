import {
  attachRally,
  createRallySentence,
  fitsRally,
  type GamePlayer,
  getRallyArrows,
  JLPT_LEVELS,
  type JlptLevel,
  judgeRally,
  type RallyArrow,
  type RallyPiece,
  type RallySpecial,
} from "@ie307/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import {
  getBotChance,
  planBotAct,
  planBotHit,
  readByWordOrder,
} from "./bot.js";
import {
  act,
  drawOffers,
  getActMs,
  getGain,
  getGoal,
  getRallyResult,
  getReady,
  hit,
  hitAnything,
  MAX_HITS,
  type RallyMatch,
  startNextPoint,
  startRally,
  viewRally,
} from "./rally.js";

const A = 1;
const B = 2;

function toRandom(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function toPlayer(id: number, level: JlptLevel): GamePlayer {
  return { id, level, score: 0, lives: 0, hints: 0 };
}

function toMatch(
  levels: [JlptLevel, JlptLevel] = ["N5", "N5"],
  seed = 7,
): RallyMatch {
  const players = [toPlayer(A, levels[0]), toPlayer(B, levels[1])];
  return { players, state: startRally(players, A, toRandom(seed)) };
}

const PLAIN = createRallySentence("eat", "cat", "fish");
const PASSIVE: RallyPiece = { type: "passive" };
const RED: RallyPiece = { type: "modifier", puppet: "redFish" };

let match: RallyMatch;
beforeEach(() => {
  match = toMatch();
  match.state.sentence = PLAIN;
  match.state.offers = [PASSIVE, RED];
});

function serve() {
  const { turn } = match.state;
  expect(hit(match, A, { turn, offer: 0, order: ["ni", "ga"] })).toBe(true);
}

function answer(playerId: number, arrows: RallyArrow[], isTimeUp = false) {
  const { turn } = match.state;
  return act(match, playerId, { turn, arrows, isTimeUp }, toRandom(3));
}

const RIGHT: RallyArrow = {
  from: "redFish",
  to: "catInBox",
  action: "eat",
  stamp: 1,
};
const BY_ORDER: RallyArrow = { ...RIGHT, from: "catInBox", to: "redFish" };

describe("the start", () => {
  it("gives both one special piece and the server up to five that fit", () => {
    const { state } = toMatch();
    expect(state).toMatchObject({ phase: "attach", activeId: A, hits: 0 });
    expect(state.sides.map(({ owned }) => owned.length)).toEqual([1, 1]);
    expect(state.offers!.length).toBeGreaterThan(0);
    expect(state.offers!.length).toBeLessThanOrEqual(5);
    expect(state.sentence.pieces).toEqual([]);
    expect(state.sentence.doer).not.toBe(state.sentence.target);
  });

  it("makes it easier for the weaker one", () => {
    const goals = JLPT_LEVELS.map((level) => getGoal("N5", level));
    expect(goals).toEqual([3, 3, 2, 2, 1]);
    expect(getGoal("N1", "N5")).toBe(3);
    expect(getGoal("N4", "N1")).toBe(2);
  });

  it("offers every owned piece that fits, then modifiers", () => {
    const owned: RallySpecial[] = ["passive", "times"];
    const offers = drawOffers(PLAIN, owned, toRandom(5));
    expect(offers.map(({ type }) => type).sort()).toEqual([
      "modifier",
      "modifier",
      "modifier",
      "passive",
      "times",
    ]);
    const negative = attachRally(PLAIN, { type: "negative" });
    expect(
      drawOffers(negative, owned, toRandom(5)).map(({ type }) => type),
    ).toEqual(["modifier", "modifier", "modifier", "modifier"]);
    const all: RallySpecial[] = [
      "passive",
      "causative",
      "negative",
      "times",
      "companion",
      "before",
    ];
    expect(drawOffers(PLAIN, all, toRandom(5))).toHaveLength(5);
  });
});

describe("the clock", () => {
  it("gets shorter with each return but never less than ten seconds", () => {
    expect(JLPT_LEVELS.map((level) => getActMs(level, 1))).toEqual([
      40_000, 36_000, 32_000, 28_000, 24_000,
    ]);
    expect(getActMs("N5", 2)).toBe(38_000);
    expect(getActMs("N1", 8)).toBe(10_000);
    expect(getActMs("N1", 19)).toBe(10_000);
  });
});

describe("attaching", () => {
  it("sends the sentence to the other player and hides the offers", () => {
    serve();
    expect(match.state).toMatchObject({
      phase: "act",
      activeId: B,
      hits: 1,
      offers: null,
      sentence: { pieces: [PASSIVE], order: ["ni", "ga"] },
    });
  });

  it.each([
    ["out of turn", B, { offer: 0, order: ["ga", "ni"] }],
    ["a piece that was not offered", A, { offer: 2, order: ["ga", "ni"] }],
    ["no piece although some fit", A, { offer: null, order: ["ga", "wo"] }],
    ["an order that loses a chunk", A, { offer: 0, order: ["ga"] }],
    ["an order that doubles a chunk", A, { offer: 0, order: ["ga", "ga"] }],
    ["the chunks of the old sentence", A, { offer: 0, order: ["ga", "wo"] }],
  ] as const)("refuses %s", (_, playerId, { offer, order }) => {
    const { turn } = match.state;
    expect(hit(match, playerId, { turn, offer, order: [...order] })).toBe(
      false,
    );
    expect(match.state).toMatchObject({ phase: "attach", turn, hits: 0 });
  });

  it("counts only once when it is sent twice", () => {
    const { turn } = match.state;
    const move = { turn, offer: 0, order: ["ni" as const, "ga" as const] };
    expect(hit(match, A, move)).toBe(true);
    expect(hit(match, A, move)).toBe(false);
    expect(match.state.hits).toBe(1);
  });

  it("adds an offered piece when the time is up", () => {
    hitAnything(match, toRandom(9));
    expect(match.state).toMatchObject({ phase: "act", activeId: B, hits: 1 });
    expect(match.state.sentence.pieces).toHaveLength(1);
  });

  it("may only change the order when nothing fits any more", () => {
    match.state.offers = [];
    const { turn } = match.state;
    expect(hit(match, A, { turn, offer: null, order: ["wo", "ga"] })).toBe(
      true,
    );
    expect(match.state.sentence).toEqual({ ...PLAIN, order: ["wo", "ga"] });
  });
});

describe("acting out", () => {
  beforeEach(serve);

  it("lets whoever is right attach the next piece", () => {
    expect(answer(B, [RIGHT])).toBe(true);
    expect(match.state).toMatchObject({ phase: "attach", activeId: B });
    for (const piece of match.state.offers!) {
      expect(fitsRally(match.state.sentence, piece)).toBe(true);
    }
    expect(match.players.map(({ score }) => score)).toEqual([0, 0]);
  });

  it.each([
    ["word order", [BY_ORDER], "who"],
    ["nothing at all", [], "nothing"],
    ["an arrow too many", [RIGHT, { ...RIGHT, to: "oni" }], "extra"],
  ] as const)("costs the point for %s", (_, arrows, kind) => {
    match.state.sides[1].owned = ["times"];
    expect(answer(B, [...arrows])).toBe(true);
    expect(match.players.map(({ score }) => score)).toEqual([1, 0]);
    expect(match.state).toMatchObject({
      phase: "reveal",
      activeId: B,
      past: [
        {
          winnerId: A,
          loserId: B,
          arrows,
          mistake: { kind },
          gained: "passive",
        },
      ],
    });
    expect(match.state.sides[1].owned).toEqual(["times", "passive"]);
  });

  it("costs the point when the time is up, even with the right arrows", () => {
    answer(B, [RIGHT], true);
    expect(match.state.past[0]).toMatchObject({
      arrows: [RIGHT],
      mistake: { kind: "timeUp" },
    });
  });

  it("ignores the wrong player, an old turn and a second answer", () => {
    const { turn } = match.state;
    expect(answer(A, [BY_ORDER])).toBe(false);
    expect(
      act(match, B, { turn: turn - 1, arrows: [BY_ORDER], isTimeUp: false }),
    ).toBe(false);
    expect(answer(B, [BY_ORDER])).toBe(true);
    expect(act(match, B, { turn, arrows: [RIGHT], isTimeUp: false })).toBe(
      false,
    );
    expect(match.state.past).toHaveLength(1);
  });
});

describe("the piece the loser keeps", () => {
  const sentence = [
    { type: "times", count: 2 } as const,
    { type: "companion", noun: "dog" } as const,
    RED,
  ].reduce(attachRally, PLAIN);

  it("is the newest special one that is new to them", () => {
    expect(getGain(sentence, ["passive"])).toBe("companion");
    expect(getGain(sentence, ["companion"])).toBe("times");
    expect(getGain(sentence, ["companion", "times"])).toBeNull();
    expect(getGain(attachRally(PLAIN, RED), [])).toBeNull();
  });

  it("is only the last one when that is a special piece", () => {
    const last = attachRally(sentence, PASSIVE);
    expect(getGain(last, ["times"])).toBe("passive");
    expect(getGain(last, ["passive"])).toBeNull();
  });
});

describe("the reveal and the end", () => {
  it("goes on once both are ready, and the other one serves", () => {
    serve();
    answer(B, [BY_ORDER]);
    const { turn } = match.state;
    expect(getReady(match, A, turn)).toBe(false);
    expect(getReady(match, A, turn)).toBe(false);
    expect(getReady(match, B, turn - 1)).toBe(false);
    expect(getReady(match, B, turn)).toBe(true);
    startNextPoint(match, A, toRandom(4));
    expect(match.state).toMatchObject({
      phase: "attach",
      activeId: B,
      hits: 0,
      readyIds: [],
      sentence: { pieces: [] },
    });
    expect(getReady(match, A, match.state.turn)).toBe(false);
  });

  it("is won at the own goal", () => {
    match = toMatch(["N5", "N2"]);
    expect(getRallyResult(match)).toBeNull();
    match.players[1].score = 2;
    expect(getRallyResult(match)).toBeNull();
    match.players[0].score = 2;
    expect(getRallyResult(match)).toBe(A);
  });

  it("comes even when nobody ever misreads", () => {
    let points = 0;
    while (getRallyResult(match) === null) {
      hitAnything(match, toRandom(points + 11));
      const { state } = match;
      while (state.phase === "act") {
        const arrows = getRallyArrows(state.sentence);
        expect(answer(state.activeId, arrows)).toBe(true);
        if (match.state.phase === "attach") hitAnything(match);
      }
      expect(state.hits).toBe(MAX_HITS);
      expect(state.past.at(-1)!.mistake).toBeNull();
      points += 1;
      startNextPoint(match, A);
    }
    expect(points).toBeLessThanOrEqual(5);
  });
});

it("shows the offers only to the one who attaches", () => {
  expect(viewRally(match.state, A).offers).toHaveLength(2);
  expect(viewRally(match.state, B).offers).toBeNull();
  expect(viewRally(match.state, null).offers).toBeNull();
  serve();
  const seen = JSON.stringify(viewRally(match.state, B));
  expect(seen).not.toContain("redFish");
  expect(viewRally(match.state, B).past).toEqual([]);
});

describe("a simulated learner", () => {
  const hard = [PASSIVE, RED, { type: "times", count: 3 } as const].reduce(
    attachRally,
    PLAIN,
  );

  it("reads worse at a lower level, in longer sentences and with new pieces", () => {
    const chances = JLPT_LEVELS.map((level) => getBotChance(hard, level, []));
    expect(chances).toEqual(chances.toSorted((a, b) => a - b));
    expect(new Set(chances).size).toBe(5);
    expect(getBotChance(PLAIN, "N5", [])).toBeGreaterThan(chances[0]);
    expect(getBotChance(hard, "N5", ["passive", "times"])).toBeGreaterThan(
      chances[0],
    );
  });

  it("is right as often as planned, and really wrong otherwise", () => {
    const random = toRandom(42);
    const plans = Array.from({ length: 2_000 }, () =>
      planBotAct(hard, "N3", ["passive"], 32_000, random),
    );
    const right = plans.filter(
      ({ arrows }) => judgeRally(hard, arrows) === null,
    ).length;
    expect(right / plans.length).toBeCloseTo(
      getBotChance(hard, "N3", ["passive"]),
      1,
    );
    const kinds = new Set(
      plans.map(({ arrows }) => judgeRally(hard, arrows)?.kind ?? "right"),
    );
    expect(kinds).toEqual(new Set(["right", "who", "count"]));
    for (const { ms } of plans) {
      expect(ms).toBeGreaterThanOrEqual(4_000);
      expect(ms).toBeLessThanOrEqual(25_600);
    }
    expect(planBotAct(hard, "N3", [], 10_000, random).ms).toBeLessThanOrEqual(
      8_000,
    );
  });

  it("falls for word order, which the passive turns around", () => {
    expect(readByWordOrder(attachRally(PLAIN, PASSIVE))).toMatchObject([
      { from: "catInBox", to: "redFish", action: "eat" },
    ]);
  });

  it("always has a wrong answer and a move that is allowed", () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const random = toRandom(seed * 7919);
      const game = toMatch(["N5", "N1"], seed);
      for (let turns = 0; turns < 8; turns += 1) {
        const { state } = game;
        const { ms, ...choice } = planBotHit(state, random);
        expect(ms).toBeGreaterThan(0);
        expect(hit(game, state.activeId, { turn: state.turn, ...choice })).toBe(
          true,
        );
        const failing = planBotAct(
          state.sentence,
          "N5",
          [],
          40_000,
          () => 0.95,
        );
        expect(judgeRally(state.sentence, failing.arrows)).not.toBeNull();
        const { turn, activeId } = state;
        const arrows = getRallyArrows(state.sentence);
        act(game, activeId, { turn, arrows, isTimeUp: false }, random);
      }
    }
  });

  it("prefers special pieces and changes the order now and then", () => {
    const random = toRandom(77);
    const state = { sentence: PLAIN, offers: [RED, PASSIVE, RED, RED] };
    const plans = Array.from({ length: 1_000 }, () =>
      planBotHit(state, random),
    );
    const share = (count: number) => count / plans.length;
    expect(
      share(plans.filter(({ offer }) => offer === 1).length),
    ).toBeGreaterThan(0.7);
    expect(
      share(plans.filter(({ order }) => order[0] !== "ga").length),
    ).toBeCloseTo(0.4, 1);
  });
});
