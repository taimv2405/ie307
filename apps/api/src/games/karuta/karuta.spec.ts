import {
  getSpeechMs,
  karutaStateSchema,
  type KarutaTouchRequest,
} from "@ie307/contracts";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { toRandom } from "../../../test/karuta-simulation.js";
import {
  addClip,
  calmDown,
  drawReading,
  getClip,
  getKarutaResult,
  getMat,
  getSide,
  isHalfway,
  judgeReading,
  LATEST_START_MS,
  type KarutaMatch,
  MAX_TURNS,
  openMat,
  openSending,
  sendAnyCards,
  sendCard,
  shuffleMat,
  startKaruta,
  toKarutaView,
  touchCard,
} from "./karuta.js";
import { KarutaLibrary, type KarutaRow } from "./karuta-library.js";
import { drawPack } from "./karuta-pack.js";

const ALICE = 1;
const BOB = 2;

let rows: KarutaRow[];
let match: KarutaMatch;

beforeAll(async () => {
  rows = await new KarutaLibrary().load();
});

const start = (seed = 1, levels = ["N4", "N4"] as ["N4", "N4" | "N2" | "N1"]) =>
  startKaruta(
    levels.map((level, index) => ({
      id: index + 1,
      level,
      score: 0,
      lives: 0,
      hints: 0,
    })),
    rows,
    new Map(),
    toRandom(seed),
  );

beforeEach(() => {
  match = start();
});

function read(ownerId: number | null) {
  calmDown(match);
  const reading = drawReading(match);
  if (ownerId === null) {
    const mat = getMat(match);
    reading.row = rows.find(
      (row) =>
        !match.log.has(row.id) &&
        mat.every(
          (card) =>
            !row.alsoFits.includes(card.row.id) &&
            card.row.verbReading !== row.verbReading,
        ),
    )!;
    reading.cardId = null;
    match.log.set(reading.row.id, {
      row: reading.row,
      wasOnMat: false,
      reads: 1,
      takenById: null,
      bestMs: new Map(),
    });
  } else {
    const [card] = getSide(match, ownerId);
    reading.row = card.row;
    reading.cardId = card.id;
  }
  return reading;
}

function touch(
  playerId: number,
  cardId: number | null,
  reactionMs: number,
  more: Partial<KarutaTouchRequest> = {},
) {
  touchCard(
    match,
    playerId,
    { turn: match.turn, cardId, reactionMs, voice: "machine", ...more },
    reactionMs,
  );
}

const getScores = () => match.players.map(({ score }) => score);
const getWrong = (rightId: number | null) =>
  getMat(match).find(({ id }) => id !== rightId)!.id;

describe("the start", () => {
  it("gives each side the eight cards its player studied", () => {
    expect(getScores()).toEqual([8, 8]);
    for (const id of [ALICE, BOB]) {
      expect(
        getSide(match, id)
          .map(({ row }) => row.id)
          .sort(),
      ).toEqual(
        match.studies
          .get(id)!
          .map((row) => row.id)
          .sort(),
      );
      expect(new Set(getSide(match, id).map(({ slot }) => slot))).toEqual(
        new Set([0, 1, 2, 3, 4, 5, 6, 7]),
      );
    }
  });

  it("gives who is ahead more cards to get rid of", () => {
    match = start(1, ["N4", "N2"]);
    expect(getScores()).toEqual([5, 11]);
    match = start(1, ["N4", "N1"]);
    expect(getScores()).toEqual([4, 12]);
  });

  it("prefers pairs that are new or were missed", () => {
    const known = new Map(
      rows
        .slice(0, 100)
        .map((row) => [row.id, { reads: 5, takes: 4, bestMs: 900 }]),
    );
    const count = Array.from({ length: 60 }, (_, seed) =>
      drawPack(rows, "N3", [known, known], toRandom(seed)),
    )
      .flat(2)
      .filter(({ id }) => known.has(id)).length;
    const usual = Array.from({ length: 60 }, (_, seed) =>
      drawPack(rows, "N3", [], toRandom(seed)),
    )
      .flat(2)
      .filter(({ id }) => known.has(id)).length;
    expect(count).toBeLessThan(usual * 0.75);
  });
});

describe("a reading", () => {
  it("is won by the shorter time, not by who arrives first", () => {
    const { cardId } = read(ALICE);
    touch(ALICE, cardId, 1_900);
    touch(BOB, cardId, 1_500);
    expect(judgeReading(match)).toMatchObject({
      takenById: BOB,
      aheadMs: 400,
      wonAtHome: false,
      faultIds: [],
    });
    expect(match.sending).toEqual({ playerId: BOB, count: 1 });
    expect(getScores()).toEqual([7, 8]);
  });

  it("goes to the side the card lies on when it is too close to call", () => {
    const { cardId } = read(ALICE);
    touch(BOB, cardId, 1_500);
    touch(ALICE, cardId, 1_570);
    expect(judgeReading(match)).toMatchObject({
      takenById: ALICE,
      wonAtHome: true,
      aheadMs: 70,
    });
    expect(match.sending).toBeNull();
  });

  it("brings a card from the other after a wrong touch", () => {
    const { cardId } = read(ALICE);
    touch(ALICE, getWrong(cardId), 900);
    touch(BOB, null, 2_000);
    expect(judgeReading(match)).toMatchObject({
      takenById: null,
      faultIds: [ALICE],
    });
    expect(match.sending).toEqual({ playerId: BOB, count: 1 });
    openSending(match);
    const [card] = getSide(match, BOB);
    sendCard(match, BOB, { turn: match.turn, cardId: card.id });
    expect(getScores()).toEqual([9, 7]);
    expect(card.slot).toBe(8);
    expect(match.arrivedIds).toEqual([card.id]);
  });

  it("sends two cards when the other touched wrong first", () => {
    const { cardId } = read(ALICE);
    touch(ALICE, getWrong(cardId), 900);
    touch(BOB, cardId, 1_500);
    judgeReading(match);
    expect(match.sending).toEqual({ playerId: BOB, count: 2 });
    openSending(match);
    sendAnyCards(match);
    expect(getScores()).toEqual([9, 6]);
  });

  it("forgives a wrong touch after the card was gone", () => {
    const { cardId } = read(ALICE);
    touch(ALICE, cardId, 1_200);
    touch(BOB, getWrong(cardId), 1_700);
    expect(judgeReading(match).faultIds).toEqual([]);
    expect(match.sending).toBeNull();
    expect(getScores()).toEqual([7, 8]);
  });

  it("changes nothing when both touch wrong", () => {
    const { cardId } = read(ALICE);
    touch(ALICE, getWrong(cardId), 900);
    touch(BOB, getWrong(cardId), 1_000);
    expect(judgeReading(match).faultIds).toEqual([ALICE, BOB]);
    expect(match.sending).toBeNull();
    expect(getScores()).toEqual([8, 8]);
  });

  it("punishes a touch when no card fits", () => {
    read(null);
    touch(BOB, getWrong(null), 1_200);
    touch(ALICE, null, 2_000);
    expect(judgeReading(match)).toMatchObject({
      cardId: null,
      faultIds: [BOB],
    });
    expect(match.sending).toEqual({ playerId: ALICE, count: 1 });
  });

  it("counts under a tenth of a second as a guess", () => {
    const { cardId } = read(ALICE);
    touch(BOB, cardId, 60);
    touch(ALICE, cardId, 1_500);
    const outcome = judgeReading(match);
    expect(outcome).toMatchObject({ takenById: ALICE, faultIds: [BOB] });
    expect(outcome.touches[0]).toMatchObject({ isEarly: true, isRight: false });
  });

  it("gives a made up time no more than the head start of a slow phone", () => {
    const { cardId, row } = read(ALICE);
    const sinceMs = 1_400 + LATEST_START_MS + 100;
    touch(ALICE, cardId, 1_400);
    touchCard(
      match,
      BOB,
      { turn: match.turn, cardId, reactionMs: 101, voice: "machine" },
      sinceMs,
    );
    expect(judgeReading(match)).toMatchObject({
      takenById: ALICE,
      aheadMs: 100,
    });
    expect(LATEST_START_MS).toBeLessThanOrEqual(1_200);
    expect(match.log.get(row.id)!.bestMs.get(BOB)).toBeUndefined();
    expect(match.log.get(row.id)!.bestMs.get(ALICE)).toBe(1_400);
  });

  it("counts nobody faster than the voice reaches the particle", () => {
    const { cardId, row } = read(ALICE);
    touch(ALICE, cardId, 150);
    touch(BOB, null, 0);
    expect(judgeReading(match).touches[0].timeMs).toBe(
      getSpeechMs(row.nounReading),
    );
    expect(match.log.get(row.id)!.bestMs.size).toBe(0);
  });

  it("does not believe a phone that claims to have started late", () => {
    const { cardId } = read(ALICE);
    touchCard(
      match,
      BOB,
      { turn: match.turn, cardId, reactionMs: 400, voice: "machine" },
      5_000,
    );
    expect(match.reading!.touches[0].timeMs).toBe(5_000 - LATEST_START_MS);
  });

  it("takes a drawn out recording off the time of who hears it", () => {
    const { cardId, row } = read(ALICE);
    match.phase = "memorize";
    addClip(match, {
      id: "clip",
      pairId: match.studies.get(ALICE)!.find(({ id }) => id === row.id)!.id,
      playerId: ALICE,
      audio: Buffer.alloc(50),
      speechMs: getSpeechMs(row.nounReading + row.particle) + 500,
    });
    match.phase = "listen";
    touch(BOB, cardId, 1_700, { voice: "clip" });
    touch(ALICE, cardId, 1_400);
    expect(judgeReading(match)).toMatchObject({ takenById: BOB, aheadMs: 200 });
  });

  it("lets a player go on after a card that nearly fits", () => {
    const { cardId, row } = read(ALICE);
    const near = getMat(match).find(({ id }) => id !== cardId)!;
    match.reading!.row = { ...row, mightFit: [near.row.id] };
    touch(ALICE, near.id, 900);
    expect(match.reading!.touches).toEqual([]);
    expect(toKarutaView(match, ALICE, false)).toMatchObject({
      nearIds: [near.id],
      myTouch: null,
    });
    expect(toKarutaView(match, BOB, false).nearIds).toEqual([]);
    touch(ALICE, cardId, 1_600);
    touch(BOB, null, 0);
    expect(judgeReading(match)).toMatchObject({
      takenById: ALICE,
      faultIds: [],
    });
  });

  it("accepts one touch each, of a card that is there, in time", () => {
    const { cardId } = read(ALICE);
    touch(ALICE, cardId, 1_000);
    expect(() => touch(ALICE, cardId, 1_100)).toThrow(ConflictException);
    expect(() => touch(BOB, cardId, 1_100, { turn: 9 })).toThrow(
      ConflictException,
    );
    judgeReading(match);
    expect(() => touch(BOB, cardId, 1_200)).toThrow(ConflictException);
    read(BOB);
    expect(() => touch(BOB, cardId, 1_200)).toThrow(ConflictException);
  });
});

describe("the end", () => {
  it("comes with an empty side", () => {
    for (let left = 7; left >= 0; left -= 1) {
      expect(getKarutaResult(match)).toBeNull();
      const { cardId } = read(ALICE);
      touch(ALICE, cardId, 1_000);
      touch(BOB, null, 1_000);
      judgeReading(match);
      expect(getScores()).toEqual([left, 8]);
    }
    expect(getKarutaResult(match)).toBe(ALICE);
    expect(match.sending).toBeNull();
  });

  it("comes after enough readings, with a draw when both are level", () => {
    match.turn = MAX_TURNS;
    expect(getKarutaResult(match)).toBe("draw");
    match.players[0].score = 5;
    expect(getKarutaResult(match)).toBe(ALICE);
  });
});

describe("the second half", () => {
  it("shuffles the cards and reads whole situations", () => {
    expect(isHalfway(match)).toBe(false);
    for (let taken = 0; taken < 4; taken += 1) {
      const { cardId } = read(ALICE);
      touch(ALICE, cardId, 1_000);
      touch(BOB, null, 1_000);
      expect(judgeReading(match).situation).toBeNull();
    }
    expect(isHalfway(match)).toBe(true);
    shuffleMat(match);
    expect(isHalfway(match)).toBe(false);
    expect(new Set(getSide(match, ALICE).map(({ slot }) => slot))).toEqual(
      new Set([0, 1, 2, 3]),
    );
    calmDown(match);
    const { row, isSituation } = drawReading(match);
    expect(isSituation).toBe(true);
    const view = toKarutaView(match, ALICE, false);
    expect(view.call!.lead!.text + view.call!.text).toBe(row.situation);
    touch(ALICE, null, 0);
    touch(BOB, null, 0);
    expect(judgeReading(match).situation!.text).toBe(
      row.situation + row.ending,
    );
  });
});

describe("what a player sees", () => {
  it("is only their own pairs while studying, then the whole mat", () => {
    const study = karutaStateSchema.parse(toKarutaView(match, ALICE, false));
    expect(study.cards).toEqual([]);
    expect(study.open).toBeNull();
    expect(study.study!.map(({ id }) => id)).toEqual(
      match.studies.get(ALICE)!.map(({ id }) => id),
    );
    openMat(match);
    const mat = karutaStateSchema.parse(toKarutaView(match, ALICE, false));
    expect(mat.open).toHaveLength(16);
    expect(mat.cards).toHaveLength(16);
  });

  it("never holds the next call, the answer or what the other did", () => {
    calmDown(match);
    expect(toKarutaView(match, ALICE, false).call).toBeNull();
    const { cardId } = read(null);
    expect(cardId).toBeNull();
    touch(BOB, getWrong(null), 1_000);
    const view = karutaStateSchema.parse(toKarutaView(match, ALICE, false));
    expect(view.outcome).toBeNull();
    expect(view.myTouch).toBeNull();
    expect(view.sending).toBeNull();
    expect(JSON.stringify(view)).not.toContain("denwa-");
    expect(toKarutaView(match, BOB, false).myTouch).not.toBeNull();
  });

  it("has recordings of the other, never their own", () => {
    const [pair] = match.studies.get(ALICE)!;
    const clip = {
      id: "clip",
      pairId: pair.id,
      playerId: ALICE,
      audio: Buffer.alloc(50),
      speechMs: 800,
    };
    addClip(match, clip);
    expect(() => addClip(match, { ...clip, playerId: BOB })).toThrow(
      NotFoundException,
    );
    expect(toKarutaView(match, BOB, false).clipIds).toEqual(["clip"]);
    expect(toKarutaView(match, ALICE, false).clipIds).toEqual([]);
    expect(getClip(match, BOB, "clip").audio).toHaveLength(50);
    expect(() => getClip(match, ALICE, "clip")).toThrow(NotFoundException);
  });

  it("ends with every pair, own times and records", () => {
    const { cardId, row } = read(ALICE);
    match.records = new Map([
      [ALICE, new Map([[row.id, { reads: 2, takes: 1, bestMs: 1_600 }]])],
    ]);
    touch(ALICE, cardId, 1_200);
    touch(BOB, null, 0);
    judgeReading(match);
    const view = karutaStateSchema.parse(toKarutaView(match, ALICE, true));
    expect(view.review).toHaveLength(16);
    const order = view.review!.map(({ id }) => id);
    expect(order.indexOf(row.id)).toBeLessThan(2);
    expect(view.review!.find(({ id }) => id === row.id)).toMatchObject({
      takenById: ALICE,
      myMs: 1_200,
      bestMs: 1_200,
      isRecord: true,
      isNew: false,
    });
    const theirs = toKarutaView(match, BOB, true).review!;
    expect(theirs.find(({ id }) => id === row.id)).toMatchObject({
      myMs: null,
      bestMs: null,
      isNew: true,
    });
  });
});
