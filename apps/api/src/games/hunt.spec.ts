import { HUNT_OBJECT_IDS, HUNT_ROUNDS } from "@ie307/contracts";
import { describe, expect, it } from "vitest";
import {
  drawTargets,
  endRound,
  getHuntResult,
  type HuntMatch,
  startHunt,
  startNextRound,
  voteToSkip,
} from "./hunt.js";
import { HUNT_CLASSES } from "./hunt-classes.js";
import { readDetections } from "./object-detector.js";

const ME = 1;
const PARTNER = 2;

function createMatch(): HuntMatch {
  const player = { level: "N5" as const, score: 0, lives: 0, hints: 0 };
  const targets = drawTargets();
  return {
    players: [
      { ...player, id: ME },
      { ...player, id: PARTNER },
    ],
    targets,
    state: startHunt(targets),
  };
}

/** Plays the rounds with these winners and returns the result after each. */
function play(winners: (number | null)[]) {
  const match = createMatch();
  return winners.map((winner) => {
    endRound(match, winner);
    const result = getHuntResult(match);
    if (result === null) startNextRound(match);
    return result;
  });
}

describe("rounds", () => {
  it("never asks for the same object twice", () => {
    expect(new Set(drawTargets()).size).toBe(HUNT_OBJECT_IDS.length);
  });

  it("ends as soon as nobody can catch up", () => {
    expect(play([ME, ME, ME])).toEqual([null, null, ME]);
    expect(play([ME, null, null, ME])).toEqual([null, null, null, ME]);
  });

  it("compares the points after the last round", () => {
    const last = (winners: (number | null)[]) => play(winners).at(-1);
    expect(HUNT_ROUNDS).toBe(5);
    expect(last([ME, PARTNER, ME, PARTNER, PARTNER])).toBe(PARTNER);
    expect(last([ME, PARTNER, null, null, null])).toBe("draw");
    expect(last([null, null, null, null, null])).toBe("draw");
  });

  it("skips an object only when both want to", () => {
    const match = createMatch();
    expect(voteToSkip(match, ME)).toBe(false);
    expect(voteToSkip(match, ME)).toBe(false);
    expect(voteToSkip(match, PARTNER)).toBe(true);
    startNextRound(match);
    expect(match.state).toMatchObject({ round: 2, skippedByIds: [] });
  });

  it("remembers what was found by whom", () => {
    const match = createMatch();
    const [first, second] = match.targets;
    endRound(match, PARTNER);
    startNextRound(match);
    endRound(match, null);
    expect(match.state.past).toEqual([
      { targetId: first, foundById: PARTNER },
      { targetId: second, foundById: null },
    ]);
  });
});

describe("reading the detector's answer", () => {
  const CLASSES = 366;

  it("maps classes to objects, the surest first", () => {
    const scores = new Float32Array(2 * CLASSES).fill(-9);
    scores[HUNT_CLASSES.cup[0]] = 0.2;
    scores[CLASSES + HUNT_CLASSES.book[0]] = 3;
    // Too unsure to count.
    scores[HUNT_CLASSES.key[0]] = -1;
    expect(readDetections(scores, CLASSES)).toEqual(["book", "cup"]);
  });

  it("gives each class to one object only", () => {
    const indexes = Object.values(HUNT_CLASSES).flat();
    expect(new Set(indexes).size).toBe(indexes.length);
    expect(Math.max(...indexes)).toBeLessThan(CLASSES);
  });
});
