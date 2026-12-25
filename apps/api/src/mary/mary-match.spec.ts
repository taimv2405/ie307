import {
  MARY_PLACE_IDS,
  MARY_PLACES,
  type MaryPace,
  type MaryPlaceId,
  maryStateSchema,
} from "@ie307/contracts";
import { describe, expect, it } from "vitest";
import { planBots, runBots } from "./mary-bot.js";
import {
  answerCall,
  closeLook,
  createMatch,
  type Dice,
  getCall,
  getOther,
  getSide,
  getWakeAt,
  GRACE_MS,
  leaveMatch,
  listenToCall,
  markSeen,
  MARY_TIMES,
  type MaryMatch,
  openLook,
  placeCall,
  settleDeadlines,
  startMatch,
} from "./mary-match.js";
import { toMaryState } from "./mary-state.js";

const A = 1;
const B = 2;

function roll(seed = 7): () => number {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

function at(now: number, random = roll()): Dice {
  return { now, random };
}

function start(pace: MaryPace = "live", seed = 7, botId?: number) {
  const dice = at(0, roll(seed));
  const match = createMatch(
    pace,
    [
      { id: A, level: "N5", isBot: botId === A, haunting: "ghost" },
      { id: B, level: "N3", isBot: botId === B, haunting: "cat" },
    ],
    dice,
  );
  startMatch(match, dice);
  return { match, dice };
}

function place(match: MaryMatch, callerId: number, dice: Dice) {
  const [placeId] = getOther(match, callerId).offeredIds;
  expect(placeCall(match, callerId, placeId, false, dice)).toBe(true);
}

function answer(
  match: MaryMatch,
  playerId: number,
  isRight: boolean,
  dice: Dice,
) {
  const side = getSide(match, playerId);
  const { placeId } = getCall(side, match.round)!;
  const answerId = isRight
    ? placeId
    : side.offeredIds.find((id) => id !== placeId)!;
  expect(answerCall(match, playerId, answerId, dice)).toBe(true);
}

function playRound(
  match: MaryMatch,
  dice: Dice,
  { a, b }: { a: boolean; b: boolean },
) {
  if (match.phase === "result") {
    for (const id of [A, B]) {
      markSeen(match, id, { round: match.round, isEnd: false }, dice);
    }
  }
  expect(match.phase).toBe("placing");
  place(match, A, dice);
  place(match, B, dice);
  answer(match, A, a, dice);
  answer(match, B, b, dice);
}

const see = (match: MaryMatch, viewerId: number, now = 0) =>
  maryStateSchema.parse(
    toMaryState(
      { id: "game", roomId: "room", invitedById: A, revision: 1, match },
      viewerId,
      now,
    ),
  );

describe("the maps", () => {
  it("have four places of the right ring in every ring", () => {
    const { match } = start();
    for (const side of match.sides) {
      expect(side.rings).toHaveLength(5);
      side.rings.forEach((places, index) => {
        expect(new Set(places).size).toBe(4);
        for (const id of places) expect(MARY_PLACES[id].ring).toBe(index + 1);
      });
    }
  });

  it("have five places to draw from in every ring", () => {
    for (const ring of [1, 2, 3, 4, 5]) {
      expect(
        MARY_PLACE_IDS.filter((id) => MARY_PLACES[id].ring === ring),
      ).toHaveLength(5);
    }
  });
});

describe("a round", () => {
  it("offers three places of the ring where Mary stands", () => {
    const { match } = start();
    const target = getSide(match, B);
    expect(target.distance).toBe(5);
    expect(new Set(target.offeredIds).size).toBe(3);
    for (const id of target.offeredIds) expect(target.rings[4]).toContain(id);
  });

  it("keeps her away after a right answer and lets her come closer after a wrong one", () => {
    const { match, dice } = start();
    playRound(match, dice, { a: true, b: false });
    expect(getSide(match, A)).toMatchObject({ distance: 5, score: 1 });
    expect(getSide(match, B)).toMatchObject({ distance: 4, score: 0 });
    for (const id of [A, B]) {
      const side = getSide(match, id);
      expect(side.knownIds).toEqual([getCall(side, 1)!.placeId]);
    }
    expect(match.phase).toBe("result");
  });

  it("never calls from the same place twice in a row", () => {
    const { match, dice } = start("live", 11);
    for (let round = 1; round <= 7; round += 1) {
      playRound(match, dice, { a: true, b: true });
    }
    for (const { calls } of match.sides) {
      calls.slice(1).forEach(({ placeId }, index) => {
        expect(placeId).not.toBe(calls[index].placeId);
      });
    }
  });

  it("refuses moves that are not allowed", () => {
    const { match, dice } = start();
    const { offeredIds, rings } = getSide(match, B);
    const hidden = rings[4].find((id) => !offeredIds.includes(id))!;
    expect(placeCall(match, A, hidden, false, dice)).toBe(false);
    expect(placeCall(match, A, "kitchen", false, dice)).toBe(false);
    expect(answerCall(match, A, offeredIds[0], dice)).toBe(false);
    expect(openLook(match, A, dice)).toBe(false);
    expect(closeLook(match, A, 180, dice)).toBe(false);
    expect(listenToCall(match, A)).toBe(false);

    place(match, A, dice);
    expect(placeCall(match, A, offeredIds[1], false, dice)).toBe(false);
    place(match, B, dice);
    expect(match.phase).toBe("answering");
    const mine = getSide(match, A);
    const outside = MARY_PLACE_IDS.find((id) => !mine.offeredIds.includes(id))!;
    expect(answerCall(match, A, outside, dice)).toBe(false);
    answer(match, A, true, dice);
    expect(answerCall(match, A, mine.offeredIds[0], dice)).toBe(false);
    expect(mine.score).toBe(1);
  });

  it("lets a whisper be heard three times", () => {
    const { match, dice } = start();
    place(match, A, dice);
    place(match, B, dice);
    expect([1, 2, 3, 4].map(() => listenToCall(match, A))).toEqual([
      true,
      true,
      true,
      false,
    ]);
    expect(see(match, A).me.call?.listensLeft).toBe(0);
    expect(see(match, B).me.call?.listensLeft).toBe(3);
  });
});

function reachHome(pace: MaryPace = "live") {
  const { match, dice } = start(pace);
  for (let round = 1; round <= 5; round += 1) {
    playRound(match, dice, { a: false, b: true });
  }
  expect(match.phase).toBe("looking");
  return { match, dice };
}

describe("looking behind", () => {
  it("saves once, and she goes back to one step away", () => {
    const { match, dice } = reachHome();
    expect(see(match, A).me.look).toMatchObject({
      status: "called",
      angle: null,
      endsInMs: 20_000,
    });
    expect(closeLook(match, A, 180, dice)).toBe(false);
    expect(openLook(match, B, dice)).toBe(false);
    expect(openLook(match, A, dice)).toBe(true);
    const { angle } = see(match, A).me.look!;
    expect(angle).toBeGreaterThanOrEqual(110);
    expect(angle).toBeLessThanOrEqual(250);
    expect(closeLook(match, A, angle!, dice)).toBe(true);
    expect(getSide(match, A)).toMatchObject({
      distance: 1,
      isCaught: false,
      hasRescue: false,
    });
    expect(match).toMatchObject({ status: "playing", phase: "result" });

    playRound(match, dice, { a: false, b: true });
    expect(match).toMatchObject({
      status: "finished",
      winnerId: B,
      endReason: "caught",
    });
  });

  it.each([
    [
      "looking the wrong way",
      (match: MaryMatch, dice: Dice) => {
        openLook(match, A, dice);
        closeLook(match, A, (getSide(match, A).look!.angle + 90) % 360, dice);
      },
    ],
    [
      "giving up",
      (match: MaryMatch, dice: Dice) => {
        openLook(match, A, dice);
        closeLook(match, A, null, dice);
      },
    ],
    [
      "being too slow",
      (match: MaryMatch, dice: Dice) => {
        openLook(match, A, dice);
        expect(settleDeadlines(match, at(8_000))).toBe(false);
        settleDeadlines(match, at(8_000 + GRACE_MS));
      },
    ],
    [
      "not looking at all",
      (match: MaryMatch) => {
        settleDeadlines(match, at(20_000 + GRACE_MS));
      },
    ],
  ])("is lost by %s", (_name, fail) => {
    const { match, dice } = reachHome();
    fail(match, dice);
    expect(match).toMatchObject({
      status: "finished",
      winnerId: B,
      endReason: "caught",
    });
    expect(see(match, A).me.calls.at(-1)?.look).toBe("failed");
  });

  it("counts right answers when both are caught in one round", () => {
    const { match, dice } = start();
    playRound(match, dice, { a: true, b: false });
    for (let round = 2; round <= 5; round += 1) {
      playRound(match, dice, { a: false, b: false });
    }
    openLook(match, B, dice);
    closeLook(match, B, getSide(match, B).look!.angle, dice);
    playRound(match, dice, { a: false, b: false });
    expect(getSide(match, B).isCaught).toBe(true);
    expect(match.status).toBe("playing");
    openLook(match, A, dice);
    closeLook(match, A, null, dice);
    expect(match).toMatchObject({ winnerId: A, endReason: "caught" });
  });

  it("is a draw when both are caught with the same score", () => {
    const { match, dice } = start();
    for (let round = 1; round <= 5; round += 1) {
      playRound(match, dice, { a: false, b: false });
    }
    settleDeadlines(match, at(20_000 + GRACE_MS));
    expect(match).toMatchObject({
      status: "finished",
      winnerId: null,
      endReason: "draw",
    });
  });
});

describe("the end", () => {
  it("comes after eight rounds for the one whose Mary is farther away", () => {
    const { match, dice } = start();
    playRound(match, dice, { a: true, b: false });
    for (let round = 2; round <= 8; round += 1) {
      expect(match.status).toBe("playing");
      playRound(match, dice, { a: true, b: true });
    }
    expect(match).toMatchObject({ winnerId: A, endReason: "farther" });
  });

  it("takes up to two more rounds when both are as far away", () => {
    const { match, dice } = start();
    for (let round = 1; round <= 9; round += 1) {
      playRound(match, dice, { a: true, b: true });
      expect(match.status).toBe("playing");
    }
    playRound(match, dice, { a: true, b: true });
    expect(match).toMatchObject({
      round: 10,
      winnerId: null,
      endReason: "draw",
    });
  });

  it("can be decided in an extra round", () => {
    const { match, dice } = start();
    for (let round = 1; round <= 8; round += 1) {
      playRound(match, dice, { a: true, b: true });
    }
    playRound(match, dice, { a: false, b: true });
    expect(match).toMatchObject({ round: 9, winnerId: B });
  });

  it("is a loss for whoever leaves", () => {
    const { match } = start();
    expect(leaveMatch(match, A)).toBe(true);
    expect(match).toMatchObject({ winnerId: B, endReason: "left" });
    expect(leaveMatch(match, B)).toBe(false);
  });
});

describe("the clock", () => {
  it("places at random with the machine voice when nobody chose", () => {
    const { match, dice } = start();
    place(match, A, dice);
    const before = getCall(getSide(match, B), 1);
    expect(settleDeadlines(match, at(75_000))).toBe(false);
    settleDeadlines(match, at(75_000 + GRACE_MS));
    expect(match.phase).toBe("answering");
    expect(getCall(getSide(match, B), 1)).toEqual(before);
    const call = getCall(getSide(match, A), 1)!;
    expect(call.isRecording).toBe(false);
    expect(getSide(match, A).offeredIds).toContain(call.placeId);
  });

  it("counts a missing answer as wrong and still teaches the name", () => {
    const { match, dice } = start();
    place(match, A, dice);
    place(match, B, dice);
    answer(match, A, true, dice);
    settleDeadlines(match, at(60_000 + GRACE_MS));
    expect(getSide(match, A)).toMatchObject({ distance: 5, score: 1 });
    expect(getSide(match, B)).toMatchObject({ distance: 4, score: 0 });
    expect(see(match, B).me.calls).toEqual([
      expect.objectContaining({ answerId: null, isRight: false }),
    ]);
    expect(getSide(match, B).knownIds).toHaveLength(1);
  });

  it("shows a result for eight seconds, or until both have seen it", () => {
    const { match, dice } = start();
    playRound(match, dice, { a: true, b: true });
    expect(match.deadline).toBe(8_000);
    markSeen(match, A, { round: 1, isEnd: false }, dice);
    expect(match.phase).toBe("result");
    settleDeadlines(match, at(8_000 + GRACE_MS));
    expect(match).toMatchObject({ round: 2, phase: "placing" });
  });

  it("goes straight on in the slow pace and keeps the result for later", () => {
    const { match, dice } = start("slow");
    playRound(match, dice, { a: true, b: false });
    expect(match).toMatchObject({ round: 2, phase: "placing" });
    expect(match.deadline).toBe(MARY_TIMES.slow.placing);
    expect(see(match, A).me).toMatchObject({ seenRound: 0 });
    expect(markSeen(match, A, { round: 2, isEnd: false }, dice)).toBe(false);
    expect(markSeen(match, A, { round: 1, isEnd: false }, dice)).toBe(true);
    expect(see(match, A).me).toMatchObject({ seenRound: 1 });
    expect(getSide(match, B).seenRound).toBe(0);
  });

  it("gives everybody the full time again after a long break", () => {
    const { match } = start();
    const later = 10 * 60 * 60_000;
    settleDeadlines(match, at(later));
    expect(match).toMatchObject({ round: 1, phase: "answering" });
    expect(match.deadline).toBe(later + 60_000);
  });

  it("always knows when to look at a running game again", () => {
    const { match } = start("live", 3);
    let now = 0;
    for (let step = 0; match.status === "playing" && step < 100; step += 1) {
      const wakeAt = getWakeAt(match);
      expect(wakeAt).not.toBeNull();
      expect(wakeAt!).toBeGreaterThan(now);
      now = wakeAt!;
      expect(settleDeadlines(match, at(now, roll(step + 1)))).toBe(true);
    }
    expect(match.status).toBe("finished");
    expect(getWakeAt(match)).toBeNull();
  });
});

describe("what a player may see", () => {
  const listSecrets = (match: MaryMatch, viewerId: number) => {
    const { me, ...rest } = see(match, viewerId);
    return JSON.stringify({ me: { ...me, map: null, call: null }, ...rest });
  };

  it("is never where the call comes from before the answer", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const { match, dice } = start("live", seed);
      for (let round = 1; round <= 3; round += 1) {
        if (match.phase === "result") {
          settleDeadlines(match, at(match.deadline! + GRACE_MS, dice.random));
        }
        place(match, B, dice);
        const { placeId } = getCall(getSide(match, A), match.round)!;
        expect(see(match, A).partner.isReady).toBe(true);
        expect(see(match, A).me.call).toBeNull();
        place(match, A, dice);

        const state = see(match, A);
        expect(state.me.call).toEqual({
          candidateIds: getSide(match, A).offeredIds,
          isRecording: false,
          listensLeft: 3,
        });
        expect(state.me.calls).toHaveLength(round - 1);
        const known = state.me.map.flatMap(({ places }) =>
          places.filter(({ isKnown }) => isKnown).map(({ id }) => id),
        );
        expect([...known].sort()).toEqual(
          [...new Set(state.me.calls.map((call) => call.placeId))].sort(),
        );

        const other = structuredClone(match);
        const call = getCall(getSide(other, A), match.round)!;
        call.placeId = getSide(other, A).offeredIds.find(
          (id: MaryPlaceId) => id !== placeId,
        )!;
        expect(see(other, A)).toEqual(state);
        expect(listSecrets(other, A)).toEqual(listSecrets(match, A));

        answer(match, A, true, dice);
        expect(see(match, A).me.calls.at(-1)?.placeId).toBe(placeId);
        answer(match, B, true, dice);
      }
    }
  });

  it("is the own hand, and never the one of the other player", () => {
    const { match, dice } = start();
    expect(see(match, A).me.hand).toEqual(getSide(match, B).offeredIds);
    place(match, A, dice);
    expect(see(match, A).me).toMatchObject({
      hand: null,
      placed: { isRecording: false },
    });
    expect(JSON.stringify(see(match, B).partner)).not.toContain("placed");
    expect(see(match, B).me.hand).toEqual(getSide(match, A).offeredIds);
  });

  it("does not say where she stands before one turns around", () => {
    const { match } = reachHome();
    expect(see(match, A).me.look?.angle).toBeNull();
    expect(see(match, B).partner.look).toBe("called");
    expect(JSON.stringify(see(match, B))).not.toContain(
      `"angle":${getSide(match, A).look!.angle}`,
    );
  });
});

describe("a simulated learner", () => {
  function playAgainstBot(seed: number, level: "N5" | "N1") {
    const random = roll(seed);
    const match = createMatch(
      "live",
      [
        { id: A, level: "N5", isBot: false, haunting: "ghost" },
        { id: B, level, isBot: true, haunting: "ghost" },
      ],
      { now: 0, random },
    );
    let now = 0;
    planBots(match, { now, random });
    for (let step = 0; step < 200; step += 1) {
      if (match.status === "finished") return match;
      now = getWakeAt(match)!;
      const dice = { now, random };
      settleDeadlines(match, dice);
      runBots(match, dice);
      planBots(match, dice);
    }
    throw new Error("The game does not end");
  }

  it("takes part in every phase and always comes to an end", () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const match = playAgainstBot(seed, "N5");
      const bot = getSide(match, B);
      expect(bot.calls.every(({ answerId }) => answerId !== null)).toBe(true);
      expect(match.winnerId).not.toBe(A);
    }
  });

  it("hears better at a higher level", () => {
    const count = (level: "N5" | "N1") => {
      let right = 0;
      let all = 0;
      for (let seed = 1; seed <= 60; seed += 1) {
        const { calls, score } = getSide(playAgainstBot(seed, level), B);
        right += score;
        all += calls.length;
      }
      return right / all;
    };
    const beginner = count("N5");
    const expert = count("N1");
    expect(beginner).toBeGreaterThan(0.35);
    expect(beginner).toBeLessThan(0.65);
    expect(expert).toBeGreaterThan(0.75);
    expect(expert).toBeLessThan(1);
  });

  it("thinks for a while before it moves", () => {
    const { match, dice } = start("live", 5, B);
    planBots(match, dice);
    const { botActsAt } = getSide(match, B);
    expect(botActsAt).toBeGreaterThanOrEqual(9_000);
    expect(botActsAt).toBeLessThanOrEqual(24_000);
    expect(runBots(match, at(botActsAt! - 1))).toBe(false);
    expect(runBots(match, at(botActsAt!))).toBe(true);
    expect(getCall(getSide(match, A), 1)?.isRecording).toBe(false);
  });
});
