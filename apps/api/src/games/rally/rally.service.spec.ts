import {
  attachRally,
  type GameState,
  gameStateSchema,
  getRallyArrows,
  NO_MATCH_FILTERS,
  type RallyArrow,
  type RallyState,
  type SocialWsEvent,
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
import { toRandom } from "../../../test/karuta-simulation.js";
import { SILENT_AI } from "../../../test/silent-ai.js";
import { createDrizzleConfig } from "../../config/database.config.js";
import type { Database } from "../../db/relations.js";
import { users } from "../../db/schema.js";
import { PushService } from "../../notifications/push.service.js";
import { SocialService } from "../../social/social.service.js";
import { SocialRealtimeHub } from "../../social/ws-hub.js";
import { GamesService } from "../games.service.js";
import { KarutaLibrary } from "../karuta/karuta-library.js";
import { KarutaStore } from "../karuta/karuta-store.js";
import { NounDictionary } from "../noun-dictionary.js";
import type { ObjectDetector } from "../object-detector.js";
import { StonesLibrary } from "../stones/stones-library.js";
import { ATTACH_MS, getActMs, REVEAL_MS } from "./rally.js";

const GRACE_MS = 1_000;

let db: Database;
let hub: SocialRealtimeHub;
let social: SocialService;
let service: GamesService;
let aliceId: number;
let bobId: number;
let roomId: string;
let userSeq = 0;

async function addUser(name: string) {
  userSeq += 1;
  const [row] = await db
    .insert(users)
    .values({ email: `rally${userSeq}@example.com`, name })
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
  service = new GamesService(
    db,
    hub,
    social,
    push,
    new NounDictionary(),
    {} as ObjectDetector,
    new StonesLibrary(),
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

async function start() {
  await service.invite(aliceId, roomId, "rally");
  return service.answerInvite(bobId, roomId, true);
}

async function look(userId: number, id = roomId) {
  const { game } = await service.getRoomGames(userId, id);
  return gameStateSchema.parse(game);
}

function serve(rally: RallyState, playerId = bobId, id = roomId) {
  const piece = rally.offers!.at(0);
  const { order } = piece ? attachRally(rally.sentence, piece) : rally.sentence;
  return service.hitInRally(playerId, id, {
    turn: rally.turn,
    offer: piece ? 0 : null,
    order,
  });
}

function answer(
  { turn }: RallyState,
  arrows: RallyArrow[],
  playerId = aliceId,
  isTimeUp = false,
) {
  return service.actInRally(playerId, roomId, { turn, arrows, isTimeUp });
}

describe("a rally between two learners", () => {
  it("begins with a serve that only the server can prepare", async () => {
    const send = vi.spyOn(hub, "sendToUser");
    const { rally, turnMs } = gameStateSchema.parse(await start());
    expect(rally).toMatchObject({ phase: "attach", activeId: bobId });
    expect(rally!.offers!.length).toBeGreaterThan(0);
    expect(turnMs).toBe(ATTACH_MS);
    expect((await look(aliceId)).rally!.offers).toBeNull();

    const pushed = send.mock.calls.flatMap(([id, event]) => {
      const { game } = event as Extract<SocialWsEvent, { type: "game" }>;
      return game.rally ? [[id, game.rally.offers !== null]] : [];
    });
    expect(pushed).toEqual(
      expect.arrayContaining([
        [aliceId, false],
        [bobId, true],
      ]),
    );
    expect(pushed).toHaveLength(2);
  });

  it("goes back and forth until somebody misreads", async () => {
    const { rally } = await start();
    const served = await serve(rally!);
    expect(served.rally).toMatchObject({ phase: "act", activeId: aliceId });
    expect(served.turnMs).toBe(getActMs("N5", 1));

    const right = await answer(
      served.rally!,
      getRallyArrows(served.rally!.sentence),
    );
    expect(right.rally).toMatchObject({ phase: "attach", activeId: aliceId });
    expect(right.rally!.offers!.length).toBeGreaterThan(0);

    const returned = await serve(right.rally!, aliceId);
    expect(returned.turnMs).toBe(getActMs("N5", 2));
    const wrong = await answer(returned.rally!, [], bobId);
    expect(wrong.rally).toMatchObject({
      phase: "reveal",
      past: [
        { winnerId: aliceId, loserId: bobId, mistake: { kind: "nothing" } },
      ],
    });
    expect(wrong.players.map(({ score }) => score)).toEqual([1, 0]);
  });

  it("refuses moves out of turn, wrong pieces and the second of two requests", async () => {
    const { rally } = await start();
    await expect(serve(rally!, aliceId)).rejects.toThrow(ConflictException);
    await expect(answer(rally!, [])).rejects.toThrow(ConflictException);
    await expect(
      service.hitInRally(bobId, roomId, {
        turn: rally!.turn,
        offer: 9,
        order: rally!.sentence.order,
      }),
    ).rejects.toThrow(ConflictException);
    await expect(
      service.actInRally(await addUser("Eve"), roomId, {
        turn: rally!.turn,
        arrows: [],
        isTimeUp: false,
      }),
    ).rejects.toThrow(ForbiddenException);

    const both = await Promise.allSettled([serve(rally!), serve(rally!)]);
    expect(both.map(({ status }) => status)).toEqual(["fulfilled", "rejected"]);

    const { rally: served } = await look(aliceId);
    const answers = await Promise.allSettled([
      answer(served!, []),
      answer(served!, getRallyArrows(served!.sentence)),
    ]);
    expect(answers.map(({ status }) => status)).toEqual([
      "fulfilled",
      "rejected",
    ]);
    expect((await look(aliceId)).rally!.past).toHaveLength(1);
  });

  it("goes on by itself when the time runs out in every phase", async () => {
    await start();
    await vi.advanceTimersByTimeAsync(ATTACH_MS + GRACE_MS);
    const served = await look(aliceId);
    expect(served.rally).toMatchObject({ phase: "act", activeId: aliceId });
    expect(served.rally!.sentence.pieces).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(getActMs("N5", 1) + GRACE_MS);
    expect((await look(aliceId)).rally).toMatchObject({
      phase: "reveal",
      past: [{ loserId: aliceId, mistake: { kind: "timeUp" }, arrows: [] }],
    });

    await vi.advanceTimersByTimeAsync(REVEAL_MS);
    expect((await look(aliceId)).rally).toMatchObject({
      phase: "attach",
      activeId: aliceId,
      hits: 0,
    });
  });

  it("still takes an answer that was on its way, and what was drawn at the end", async () => {
    const { rally } = await start();
    const { rally: served } = await serve(rally!);
    await vi.advanceTimersByTimeAsync(getActMs("N5", 1) + GRACE_MS / 2);
    const arrows = getRallyArrows(served!.sentence).slice(0, 1);
    const late = await answer(served!, arrows, aliceId, true);
    expect(late.rally!.past[0]).toMatchObject({
      arrows,
      mistake: { kind: "timeUp" },
    });
  });

  it("goes on once both have seen the reveal, and ends at three points", async () => {
    let state: GameState = await start();
    for (let point = 0; point < 5; point += 1) {
      const serverId = point % 2 === 0 ? bobId : aliceId;
      const receiverId = serverId === bobId ? aliceId : bobId;
      state = await look(serverId);
      expect(state.rally!.activeId).toBe(serverId);
      state = await serve(state.rally!, serverId);
      state = await answer(state.rally!, [], receiverId);
      const { turn } = state.rally!;
      state = await service.nextInRally(aliceId, roomId, turn);
      expect(state.rally!.readyIds).toEqual([aliceId]);
      state = await service.nextInRally(bobId, roomId, turn);
      await expect(service.nextInRally(bobId, roomId, turn)).rejects.toThrow(
        ConflictException,
      );
    }
    expect(state).toMatchObject({ status: "finished", winnerId: bobId });
    expect(state.rally!.past).toHaveLength(5);
    expect(state.players.map(({ score }) => score)).toEqual([2, 3]);
    vi.useRealTimers();
    await vi.waitFor(async () =>
      expect((await service.getRoomGames(bobId, roomId)).record.wins).toBe(1),
    );
  });

  it.each(["attach", "act", "reveal"] as const)(
    "is lost by whoever leaves while they %s",
    async (phase) => {
      const { rally } = await start();
      if (phase !== "attach") {
        const { rally: served } = await serve(rally!);
        if (phase === "reveal") await answer(served!, []);
      }
      expect((await look(aliceId)).rally!.phase).toBe(phase);
      expect(await service.leave(aliceId, roomId)).toMatchObject({
        status: "finished",
        winnerId: bobId,
        endReason: "left",
      });
      await vi.advanceTimersByTimeAsync(60_000);
      expect((await look(bobId)).status).toBe("finished");
    },
  );
});

it("a simulated learner plays a whole game", async () => {
  vi.useRealTimers();
  const loneId = await addUser("Lone");
  // A beginner, because the game has to show what a wrong answer does.
  const [simulatedId] = [...(await social.getVirtualPartners())].find(
    ([, { level }]) => level === "N5",
  )!;
  const { id } = await social.openRoomWith(loneId, simulatedId);

  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockImplementation(toRandom(1));
  await service.invite(loneId, id, "rally");
  await vi.advanceTimersByTimeAsync(2_000);
  let state = await look(loneId, id);
  expect(state.rally).toMatchObject({ phase: "attach", activeId: loneId });

  const phases = new Set<string>();
  for (let step = 0; step < 1_500 && state.status === "playing"; step += 1) {
    const { turn, phase, activeId, sentence } = state.rally!;
    phases.add(`${phase}:${activeId === loneId ? "me" : "bot"}`);
    if (phase === "reveal") {
      await service.nextInRally(loneId, id, turn);
    } else if (activeId !== loneId) {
      await vi.advanceTimersByTimeAsync(1_000);
    } else if (phase === "attach") {
      await serve(state.rally!, loneId, id);
    } else {
      const arrows = sentence.pieces.length > 2 ? [] : getRallyArrows(sentence);
      await service.actInRally(loneId, id, { turn, arrows, isTimeUp: false });
    }
    state = await look(loneId, id);
  }
  expect(state).toMatchObject({ status: "finished", endReason: "won" });
  expect(phases).toContain("act:bot");
  expect(phases).toContain("reveal:bot");
}, 20_000);
