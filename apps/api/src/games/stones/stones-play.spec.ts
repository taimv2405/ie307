import {
  type GameState,
  gameStateSchema,
  NO_MATCH_FILTERS,
  type SocialWsEvent,
  type StonesState,
} from "@ie307/contracts";
import { ConflictException, ForbiddenException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createDrizzleConfig } from "../../config/database.config.js";
import type { Database } from "../../db/relations.js";
import { gameResults, users } from "../../db/schema.js";
import { PushService } from "../../notifications/push.service.js";
import { SILENT_AI } from "../../../test/silent-ai.js";
import { SocialService } from "../../social/social.service.js";
import { SocialRealtimeHub } from "../../social/ws-hub.js";
import { GamesService } from "../games.service.js";
import { KarutaLibrary } from "../karuta/karuta-library.js";
import { KarutaStore } from "../karuta/karuta-store.js";
import { NounDictionary } from "../noun-dictionary.js";
import { ObjectDetector } from "../object-detector.js";
import { type StonesData, StonesLibrary } from "./stones-library.js";
import type { StonesPlay } from "./stones-play.js";
import { CLOSING_MS, FINAL_MS, REVEAL_MS, TURN_MS } from "./stones.js";

const GRACE_MS = 1_000;

let db: Database;
let hub: SocialRealtimeHub;
let social: SocialService;
let service: GamesService;
let data: StonesData;
let aliceId: number;
let bobId: number;
let roomId: string;
let userSeq = 0;

async function addUser(name: string) {
  userSeq += 1;
  const [row] = await db
    .insert(users)
    .values({ email: `stones${userSeq}@example.com`, name })
    .returning({ id: users.id });
  return row.id;
}

beforeAll(async () => {
  const config = {
    get: () => undefined,
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService;
  const options = await createDrizzleConfig(config);
  if (!("db" in options)) throw new Error("Expected embedded PGlite DB");
  db = options.db as unknown as Database;
  hub = new SocialRealtimeHub(config);
  const push = new PushService(db);
  social = new SocialService(db, hub, push, SILENT_AI);
  social.onModuleInit();
  const library = new StonesLibrary();
  data = await library.load();
  const dictionary = new NounDictionary();
  await dictionary.load();
  service = new GamesService(
    db,
    hub,
    social,
    push,
    dictionary,
    new ObjectDetector(),
    library,
    new KarutaStore(db, new KarutaLibrary()),
  );
  service.onModuleInit();
}, 60_000);

afterAll(() => {
  service.onModuleDestroy();
  social.onModuleDestroy();
});

beforeEach(async () => {
  aliceId = await addUser("Alice");
  bobId = await addUser("Bob");
  await social.joinMatch(aliceId, { filters: NO_MATCH_FILTERS });
  const { room } = await social.joinMatch(bobId, { filters: NO_MATCH_FILTERS });
  roomId = room!.id;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const play = (id: number, act: (stones: StonesPlay) => void) =>
  service.playStones(id, roomId, act);

async function start() {
  await service.invite(aliceId, roomId, "stones");
  return service.answerInvite(bobId, roomId, true);
}

async function getState(id = aliceId): Promise<GameState> {
  const { game } = await service.getRoomGames(id, roomId);
  return gameStateSchema.parse(game);
}

const getStones = async (id = aliceId): Promise<StonesState> =>
  (await getState(id)).stones!;

const getReading = (word: string) =>
  data.words.find((other) => other.word === word)!.readings.join("");

async function digFirst(): Promise<number> {
  const { turn, turnId, columns } = await getStones();
  const column = columns.findIndex(
    ({ opened, stones }) =>
      !opened && stones.some(({ reading }) => reading === null),
  );
  const stone = columns[column].stones.findIndex(
    ({ reading }) => reading === null,
  );
  await play(turnId!, (stones) =>
    stones.turnStone(turnId!, { turn, column, stone }),
  );
  return column;
}

async function openNext(answer?: string) {
  const column = await digFirst();
  const { turn, turnId, columns } = await getStones();
  const answers = [answer ?? getReading(columns[column].word)];
  return play(turnId!, (stones) =>
    stones.openColumn(turnId!, { turn, column, answers }, () => []),
  );
}

async function openAll() {
  for (let count = 0; count < 3; count += 1) {
    await openNext();
    await vi.advanceTimersByTimeAsync(REVEAL_MS);
  }
  expect((await getStones()).phase).toBe("final");
}

async function goToFinal() {
  await start();
  await openAll();
}

describe("a game between two accounts", () => {
  it("shows each player their own side only", async () => {
    const send = vi.spyOn(hub, "sendToUser");
    const started = await start();
    expect(started.stones).toMatchObject({ turnId: bobId, phase: "dig" });
    await openAll();

    const lastFor = (id: number) => {
      const events = send.mock.calls
        .filter(([to]) => to === id)
        .map(([, event]) => event as SocialWsEvent);
      const last = events.at(-1)!;
      if (last.type !== "game") throw new Error("Expected a game");
      return last.game.stones!.finalWords.map(({ word }) => word);
    };
    expect(lastFor(aliceId)).toHaveLength(3);
    expect(lastFor(bobId)).toHaveLength(3);
    expect(lastFor(aliceId)).not.toEqual(
      expect.arrayContaining([lastFor(bobId)[0]]),
    );
    expect((await getStones(bobId)).finalWords.map(({ word }) => word)).toEqual(
      lastFor(bobId),
    );
  });

  it("is played to the end, saved, and listed afterwards", async () => {
    await goToFinal();
    for (const id of [aliceId, bobId]) {
      const { finalWords } = await getStones(id);
      for (const [index, { word }] of finalWords.entries()) {
        const answers = [id === aliceId ? getReading(word) : "ああ"];
        await play(id, (stones) =>
          stones.answerFinal(id, { index, answers }, () => []),
        );
      }
    }
    expect((await getStones()).phase).toBe("closing");
    await vi.advanceTimersByTimeAsync(CLOSING_MS);
    const over = await getState();
    expect(over).toMatchObject({ status: "finished" });
    const scoreOf = (id: number) =>
      over.players.find((player) => player.id === id)!.score;
    expect([scoreOf(aliceId), scoreOf(bobId)]).toEqual([11, 10]);
    expect(over.winnerId).toBe(aliceId);
    expect(over.stones!.review!.columns).toHaveLength(3);
    expect(over.stones!.review!.finals).toHaveLength(6);
    await vi.waitFor(async () => {
      const rows = await db.select().from(gameResults);
      expect(rows.find(({ id }) => id === over.id)).toMatchObject({
        kind: "stones",
        endReason: "won",
      });
    });
  });

  it("takes only one of two requests at the same moment", async () => {
    await start();
    const { turn } = await getStones();
    const tap = (stone: number) =>
      play(bobId, (stones) =>
        stones.turnStone(bobId, { turn, column: 0, stone }),
      );
    const turned = await Promise.allSettled([tap(0), tap(0), tap(1)]);
    expect(turned.map(({ status }) => status)).toEqual([
      "fulfilled",
      "rejected",
      "rejected",
    ]);

    const [{ word }] = (await getStones()).columns;
    const open = () =>
      play(bobId, (stones) =>
        stones.openColumn(
          bobId,
          { turn, column: 0, answers: [getReading(word)] },
          () => [],
        ),
      );
    const opened = await Promise.allSettled([open(), open()]);
    expect(opened.map(({ status }) => status)).toEqual([
      "fulfilled",
      "rejected",
    ]);
    const { players } = await getState();
    expect(players.find(({ id }) => id === bobId)!.score).toBe(5);
  });

  it("is closed to strangers and to other games", async () => {
    await start();
    const strangerId = await addUser("Charlie");
    await expect(play(strangerId, () => {})).rejects.toThrow(
      ForbiddenException,
    );
    await service.leave(aliceId, roomId);
    await expect(play(aliceId, () => {})).rejects.toThrow(ConflictException);
    await service.invite(aliceId, roomId, "shiritori");
    await service.answerInvite(bobId, roomId, true);
    await expect(play(aliceId, () => {})).rejects.toThrow(ConflictException);
  });
});

describe("the clock", () => {
  it("ends turns, explanations and the final round without anybody", async () => {
    await start();
    let guard = 0;
    while ((await getStones()).phase !== "final") {
      const { phase } = await getStones();
      await vi.advanceTimersByTimeAsync(
        phase === "reveal" ? REVEAL_MS : TURN_MS.N5 + GRACE_MS,
      );
      guard += 1;
      expect(guard).toBeLessThan(25);
    }
    expect(guard).toBe(18);
    await vi.advanceTimersByTimeAsync(FINAL_MS + GRACE_MS);
    const closing = await getStones();
    expect(closing.phase).toBe("closing");
    expect(
      closing.finalWords.every(({ result }) => result?.given === null),
    ).toBe(true);
    await vi.advanceTimersByTimeAsync(CLOSING_MS);
    expect(await getState()).toMatchObject({
      status: "finished",
      winnerId: null,
      endReason: "draw",
    });
  });

  it("still takes an answer that arrives a moment late", async () => {
    await start();
    await digFirst();
    await vi.advanceTimersByTimeAsync(TURN_MS.N5 + GRACE_MS / 2);
    const { turn } = await getStones();
    await play(bobId, (stones) => stones.pass(bobId, turn));
    expect(await getStones()).toMatchObject({ turnId: aliceId, turn: 2 });
  });

  it("goes on at once when both have read the explanation", async () => {
    await start();
    await openNext();
    const { turn } = await getStones();
    await play(aliceId, (stones) => stones.ready(aliceId, turn));
    expect((await getStones()).phase).toBe("reveal");
    await play(bobId, (stones) => stones.ready(bobId, turn));
    expect((await getStones()).phase).toBe("dig");
    await vi.advanceTimersByTimeAsync(REVEAL_MS);
    expect(await getStones()).toMatchObject({ phase: "dig", turn });
  });
});

it("is lost by whoever leaves in the final round, even when ahead", async () => {
  await goToFinal();
  const { players } = await getState();
  const ahead = [...players].sort((a, b) => b.score - a.score)[0].id;
  const left = await service.leave(ahead, roomId);
  expect(left).toMatchObject({ status: "finished", endReason: "left" });
  expect(left.winnerId).not.toBe(ahead);
  await vi.advanceTimersByTimeAsync(FINAL_MS + GRACE_MS);
  expect((await getState()).winnerId).toBe(left.winnerId);
});

it("a simulated learner plays a whole game without waiting for the clock", async () => {
  vi.useRealTimers();
  const loneId = await addUser("Lone");
  const [simulatedId] = [...(await social.getVirtualPartners()).keys()];
  const { id, partner } = await social.openRoomWith(loneId, simulatedId);
  roomId = id;

  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  await service.invite(loneId, id, "stones");
  await vi.waitFor(async () => {
    await vi.advanceTimersByTimeAsync(500);
    expect((await getState(loneId)).status).toBe("playing");
  });
  expect((await getStones(loneId)).turnId).toBe(loneId);

  let botTurns = 0;
  for (let step = 0; step < 80; step += 1) {
    const { phase, turnId, turn, columns, hasTurned, lastTurnsLeft } =
      await getStones(loneId);
    if (phase === "final") break;
    if (phase === "reveal") {
      await play(loneId, (stones) => stones.ready(loneId, turn));
      await vi.advanceTimersByTimeAsync(6_500);
      expect((await getStones(loneId)).phase).not.toBe("reveal");
    } else if (turnId === loneId) {
      if (!hasTurned && lastTurnsLeft === null) {
        const column = columns.findIndex(
          ({ opened, stones }) =>
            !opened && stones.some(({ reading }) => reading === null),
        );
        const stone = columns[column].stones.findIndex(
          ({ reading }) => reading === null,
        );
        await play(loneId, (stones) =>
          stones.turnStone(loneId, { turn, column, stone }),
        );
      }
      await play(loneId, (stones) => stones.pass(loneId, turn));
    } else {
      botTurns += 1;
      await vi.advanceTimersByTimeAsync(19_000);
      const after = await getStones(loneId);
      expect(after.turn).toBeGreaterThan(turn);
      expect(after.lastMove?.playerId).toBe(partner.id);
      expect(after.lastMove?.timedOut).toBe(false);
    }
  }
  expect(botTurns).toBeGreaterThan(1);
  expect((await getStones(loneId)).phase).toBe("final");
  await vi.advanceTimersByTimeAsync(70_000);
  expect((await getStones(loneId)).partnerAnswered).toBe(3);
  await vi.advanceTimersByTimeAsync(FINAL_MS);
  expect((await getState(loneId)).status).toBe("finished");
}, 30_000);
