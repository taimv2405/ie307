import {
  type GameState,
  gameStateSchema,
  type HuntObjectId,
  NO_MATCH_FILTERS,
  roomGamesResponseSchema,
  sayWordResponseSchema,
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
import { SILENT_AI } from "../../test/silent-ai.js";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { users } from "../db/schema.js";
import { PushService } from "../notifications/push.service.js";
import { SocialService } from "../social/social.service.js";
import { SocialRealtimeHub } from "../social/ws-hub.js";
import { GamesService } from "./games.service.js";
import { REVEAL_MS, ROUND_MS } from "./hunt.js";
import { NounDictionary } from "./noun-dictionary.js";
import type { ObjectDetector } from "./object-detector.js";
import { TURN_MS } from "./shiritori.js";
import { StonesLibrary } from "./stones/stones-library.js";

let db: Database;
let hub: SocialRealtimeHub;
let social: SocialService;
let push: PushService;
let service: GamesService;
let aliceId: number;
let bobId: number;
let roomId: string;
let userSeq = 0;

const dictionary = new NounDictionary();
const detector = {
  prepare: vi.fn(() => Promise.resolve()),
  detect: vi.fn<(photo: Buffer) => Promise<HuntObjectId[]>>(),
};
const PHOTO = Buffer.from("photo");

async function addUser(name: string) {
  userSeq += 1;
  const [row] = await db
    .insert(users)
    .values({ email: `games${userSeq}@example.com`, name })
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
  push = new PushService(db);
  social = new SocialService(db, hub, push, SILENT_AI);
  social.onModuleInit();
  service = new GamesService(
    db,
    hub,
    social,
    push,
    dictionary,
    detector as unknown as ObjectDetector,
    new StonesLibrary(),
  );
  service.onModuleInit();
  await dictionary.load();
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
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "Date"],
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  detector.prepare.mockResolvedValue(undefined);
});

async function start(kind: GameState["kind"]) {
  await service.invite(aliceId, roomId, kind);
  return service.answerInvite(bobId, roomId, true);
}

async function getState() {
  const response = roomGamesResponseSchema.parse(
    await service.getRoomGames(aliceId, roomId),
  );
  return response.game!;
}

describe("invitations", () => {
  it("start a game once the partner accepts", async () => {
    const send = vi.spyOn(hub, "sendToUser");
    const invited = gameStateSchema.parse(
      await service.invite(aliceId, roomId, "shiritori"),
    );
    expect(invited).toMatchObject({ status: "invited", invitedById: aliceId });
    expect(send).toHaveBeenCalledWith(
      bobId,
      expect.objectContaining<Partial<SocialWsEvent>>({ type: "game" }),
    );

    const playing = await service.answerInvite(bobId, roomId, true);
    expect(playing.status).toBe("playing");
    expect(playing.shiritori?.turnId).toBe(bobId);
    expect(playing.revision).toBeGreaterThan(invited.revision);
    await expect(service.invite(aliceId, roomId, "hunt")).rejects.toThrow(
      ConflictException,
    );
  });

  it("can be declined, taken back, or run out", async () => {
    await service.invite(aliceId, roomId, "hunt");
    expect((await service.answerInvite(bobId, roomId, false)).status).toBe(
      "cancelled",
    );

    await service.invite(aliceId, roomId, "hunt");
    // Alice cannot accept her own invitation.
    expect((await service.answerInvite(aliceId, roomId, true)).status).toBe(
      "cancelled",
    );

    await service.invite(aliceId, roomId, "hunt");
    vi.advanceTimersByTime(60_000);
    expect((await service.getRoomGames(bobId, roomId)).game).toBeNull();
  });

  it("count as accepted when both invite to the same game", async () => {
    await service.invite(aliceId, roomId, "shiritori");
    expect((await service.invite(bobId, roomId, "shiritori")).status).toBe(
      "playing",
    );
  });

  it("notify a partner who is away, and are closed to strangers", async () => {
    const send = vi.spyOn(push, "send").mockResolvedValue();
    await service.invite(aliceId, roomId, "hunt");
    expect(send).toHaveBeenCalledWith(
      bobId,
      expect.objectContaining({ title: "Alice", data: { roomId } }),
    );

    const strangerId = await addUser("Charlie");
    await expect(service.getRoomGames(strangerId, roomId)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.invite(strangerId, roomId, "hunt")).rejects.toThrow(
      ForbiddenException,
    );
  });
});

describe("shiritori", () => {
  it("takes words in turn and ends when the lives are used up", async () => {
    let game = await start("shiritori");
    const { nextKana } = game.shiritori!;
    const words = (await dictionary.load()).getCommon(nextKana);
    const said = sayWordResponseSchema.parse(
      await service.say(bobId, roomId, [words[0].reading]),
    );
    expect(said.problem).toBeNull();
    expect(said.game.shiritori?.turnId).toBe(aliceId);

    for (let turn = 0; turn < 10; turn += 1) {
      game = await getState();
      if (game.status === "finished") break;
      vi.advanceTimersByTime(TURN_MS.N5 + 1_000);
    }
    // Alice was the first to run out of time, so she also is the third time.
    expect(game).toMatchObject({ winnerId: bobId, endReason: "won" });

    await vi.waitFor(async () => {
      const { record } = await service.getRoomGames(bobId, roomId);
      expect(record).toEqual({ wins: 1, losses: 0, draws: 0 });
    });
  });

  it("gives the turn away for a life, and hints until they run out", async () => {
    await start("shiritori");
    await expect(service.getHint(aliceId, roomId)).rejects.toThrow(
      ConflictException,
    );
    const { game } = await service.getHint(bobId, roomId);
    expect(game.players.find(({ id }) => id === bobId)?.hints).toBe(2);

    const passed = await service.skip(bobId, roomId);
    expect(passed.shiritori).toMatchObject({
      turnId: aliceId,
      lastMiss: { playerId: bobId, reason: "passed" },
    });
    await expect(service.skip(bobId, roomId)).rejects.toThrow(
      ConflictException,
    );
  });

  it("is lost by whoever leaves or closes the chat", async () => {
    await start("shiritori");
    await social.closeRoom(aliceId, roomId);
    expect(await getState()).toMatchObject({
      status: "finished",
      winnerId: bobId,
      endReason: "left",
    });
  });
});

describe("object hunt", () => {
  it("gives the round to the first photo that shows the object", async () => {
    const { hunt } = await start("hunt");
    const target = hunt!.targetId;
    const other: HuntObjectId = target === "book" ? "cup" : "book";
    detector.detect.mockResolvedValueOnce([other]);
    const missed = await service.checkPhoto(aliceId, roomId, 1, PHOTO);
    expect(missed).toMatchObject({ found: false, seenIds: [other] });

    detector.detect.mockResolvedValueOnce([other, target]);
    const found = await service.checkPhoto(aliceId, roomId, 1, PHOTO);
    expect(found).toMatchObject({ found: true, seenIds: [other] });
    expect(found.game.hunt).toMatchObject({
      phase: "reveal",
      foundById: aliceId,
    });

    // The round is over, so this photo is not even looked at.
    await service.checkPhoto(bobId, roomId, 1, PHOTO);
    expect(detector.detect).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(REVEAL_MS);
    expect((await getState()).hunt).toMatchObject({
      round: 2,
      phase: "searching",
    });
  });

  it("waits for a photo that arrived just before the time was up", async () => {
    const { hunt } = await start("hunt");
    let answer = (_seen: HuntObjectId[]) => {};
    detector.detect.mockReturnValueOnce(
      new Promise((resolve) => (answer = resolve)),
    );
    const checking = service.checkPhoto(bobId, roomId, 1, PHOTO);
    await vi.waitFor(() => expect(detector.detect).toHaveBeenCalled());
    await vi.advanceTimersByTimeAsync(ROUND_MS + 1_000);
    expect((await getState()).hunt?.phase).toBe("searching");

    answer([hunt!.targetId]);
    expect((await checking).found).toBe(true);
    expect((await getState()).hunt?.foundById).toBe(bobId);
  });

  it("moves on without a point when both skip or the time runs out", async () => {
    await start("hunt");
    expect((await service.skip(aliceId, roomId)).hunt?.phase).toBe("searching");
    expect((await service.skip(bobId, roomId)).hunt).toMatchObject({
      phase: "reveal",
      foundById: null,
    });
    await vi.advanceTimersByTimeAsync(REVEAL_MS);
    await vi.advanceTimersByTimeAsync(ROUND_MS + 1_000);
    expect((await getState()).hunt).toMatchObject({
      round: 2,
      phase: "reveal",
      foundById: null,
    });
  });
});

describe("simulated learners", () => {
  it("accept, play their turns and never block the game", async () => {
    vi.useRealTimers();
    // Nobody else is waiting, so a simulated learner turns up.
    const loneId = await addUser("Lone");
    await social.getRooms(loneId);
    await social.joinMatch(loneId, { filters: NO_MATCH_FILTERS });
    await vi.waitFor(
      async () => expect((await social.getRooms(loneId)).rooms).toHaveLength(1),
      { timeout: 6_000, interval: 100 },
    );
    const [{ id, partner }] = (await social.getRooms(loneId)).rooms;

    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    await service.invite(loneId, id, "shiritori");
    await vi.advanceTimersByTimeAsync(2_000);
    let { game } = await service.getRoomGames(loneId, id);
    expect(game).toMatchObject({
      status: "playing",
      shiritori: { turnId: loneId },
    });

    await service.skip(loneId, id);
    await vi.advanceTimersByTimeAsync(13_000);
    ({ game } = await service.getRoomGames(loneId, id));
    expect(game?.shiritori?.turnId).toBe(loneId);
    const bot = game?.players.find((player) => player.id === partner.id);
    expect(bot!.score + (3 - bot!.lives)).toBe(1);
    await service.leave(loneId, id);
  }, 20_000);
});
