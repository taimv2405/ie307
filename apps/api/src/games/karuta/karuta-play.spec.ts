import {
  activityPhraseSchema,
  type GameState,
  gameStateSchema,
  type KarutaState,
  NO_MATCH_FILTERS,
} from "@ie307/contracts";
import { ConflictException, NotFoundException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { eq } from "drizzle-orm";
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
import { SILENT_AI } from "../../../test/silent-ai.js";
import { createDrizzleConfig } from "../../config/database.config.js";
import type { Database } from "../../db/relations.js";
import { karutaRecords, users } from "../../db/schema.js";
import { PushService } from "../../notifications/push.service.js";
import { SocialService } from "../../social/social.service.js";
import { SocialRealtimeHub } from "../../social/ws-hub.js";
import { GamesService } from "../games.service.js";
import { NounDictionary } from "../noun-dictionary.js";
import { ObjectDetector } from "../object-detector.js";
import { StonesLibrary } from "../stones/stones-library.js";
import { getSide, LATEST_START_MS } from "./karuta.js";
import { KarutaLibrary } from "./karuta-library.js";
import {
  CALM_MAX_MS,
  HURRY_MS,
  type KarutaPlay,
  MEMORIZE_MS,
  RESULT_MS,
  SEND_MS,
  STUDY_MS,
} from "./karuta-play.js";
import { KarutaStore } from "./karuta-store.js";

let db: Database;
let hub: SocialRealtimeHub;
let social: SocialService;
let store: KarutaStore;
let service: GamesService;
let aliceId: number;
let bobId: number;
let roomId: string;
let play: KarutaPlay;
let userSeq = 0;

async function addUser(name: string) {
  userSeq += 1;
  const [row] = await db
    .insert(users)
    .values({ email: `karuta${userSeq}@example.com`, name })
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
  store = new KarutaStore(db, new KarutaLibrary());
  service = new GamesService(
    db,
    hub,
    social,
    push,
    new NounDictionary(),
    new ObjectDetector(),
    new StonesLibrary(),
    store,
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
  await service.invite(aliceId, roomId, "karuta");
  await service.answerInvite(bobId, roomId, true);
  await act(aliceId, (karuta) => {
    play = karuta;
  });
}

const act = (userId: number, turn: (karuta: KarutaPlay) => void) =>
  service.playKaruta(userId, roomId, turn);

async function see(userId = aliceId): Promise<{
  game: GameState;
  karuta: KarutaState;
}> {
  const { game } = await service.getRoomGames(userId, roomId);
  const parsed = gameStateSchema.parse(game);
  return { game: parsed, karuta: parsed.karuta! };
}

async function openMat() {
  await act(aliceId, (karuta) => karuta.ready(aliceId, { phase: "study" }));
  await act(bobId, (karuta) => karuta.ready(bobId, { phase: "study" }));
}

async function hearCall() {
  await vi.advanceTimersByTimeAsync(MEMORIZE_MS);
  for (let waited = 0; play.match.phase !== "listen"; waited += 50) {
    expect(waited).toBeLessThan(CALM_MAX_MS);
    await vi.advanceTimersByTimeAsync(50);
  }
}

function touch(userId: number, cardId: number | null, reactionMs: number) {
  return act(userId, (karuta) =>
    karuta.touch(userId, {
      turn: karuta.match.turn,
      cardId,
      reactionMs,
      voice: "machine",
    }),
  );
}

describe("two people", () => {
  it("study, look at the mat, then hear a call after a hidden wait", async () => {
    await start();
    const { game, karuta } = await see();
    expect(karuta.phase).toBe("study");
    expect(karuta.study).toHaveLength(8);
    expect(game.endsInMs).toBe(STUDY_MS);

    await act(aliceId, (now) => now.ready(aliceId, { phase: "study" }));
    expect((await see()).game.endsInMs).toBe(HURRY_MS.study);
    await vi.advanceTimersByTimeAsync(HURRY_MS.study);
    expect((await see()).karuta.phase).toBe("memorize");

    await vi.advanceTimersByTimeAsync(MEMORIZE_MS);
    const calm = await see();
    expect(calm.karuta).toMatchObject({ phase: "calm", call: null, turn: 1 });
    expect(calm.game.endsInMs).toBeNull();
    await vi.advanceTimersByTimeAsync(CALM_MAX_MS);
    expect((await see()).karuta.call).not.toBeNull();
  });

  it("wait a moment for the slower network before the card is given", async () => {
    await start();
    await openMat();
    await hearCall();
    const { cardId } = play.match.reading!;
    await vi.advanceTimersByTimeAsync(2_000);
    await touch(aliceId, cardId, 1_900);
    expect((await see(bobId)).karuta).toMatchObject({
      phase: "listen",
      myTouch: null,
      outcome: null,
    });
    await vi.advanceTimersByTimeAsync(300);
    await touch(bobId, cardId, 1_500);
    const { karuta } = await see();
    expect(karuta.phase).toBe("result");
    expect(karuta.outcome).toMatchObject({ takenById: bobId, aheadMs: 400 });
  });

  it("do not wait longer than that", async () => {
    await start();
    await openMat();
    await hearCall();
    const { cardId } = play.match.reading!;
    await vi.advanceTimersByTimeAsync(1_900);
    await touch(aliceId, cardId, 1_900);
    await vi.advanceTimersByTimeAsync(LATEST_START_MS + 200);
    expect((await see()).karuta.outcome!.takenById).toBe(aliceId);
    await expect(touch(bobId, cardId, 1_000)).rejects.toThrow(
      ConflictException,
    );
  });

  async function leaveOneCard(ownerIds: number[]) {
    await start();
    await openMat();
    await hearCall();
    const { match } = play;
    for (const id of ownerIds) {
      for (const card of getSide(match, id).slice(1)) card.takenById = id;
    }
    for (const player of match.players) {
      player.score = getSide(match, player.id).length;
    }
    const [card] = getSide(match, bobId);
    Object.assign(match.reading!, { row: card.row, cardId: card.id });
    return card;
  }

  it.each([
    ["with eight cards left", 7],
    ["with one card left", null],
  ])(
    "do not lose by taking the last card of the other %s",
    async (_, aliceLeft) => {
      const card = await leaveOneCard(
        aliceLeft === null ? [aliceId, bobId] : [bobId],
      );
      await vi.advanceTimersByTimeAsync(1_600);
      await touch(aliceId, card.id, 1_500);
      await touch(bobId, null, 0);
      expect(play.match.sending).toEqual({ playerId: aliceId, count: 1 });
      await vi.advanceTimersByTimeAsync(RESULT_MS + SEND_MS + 1_000);
      const { game } = await see();
      if (aliceLeft === null) {
        expect(game).toMatchObject({ status: "finished", winnerId: aliceId });
      } else {
        expect(game.status).toBe("playing");
        expect(game.players.map(({ score }) => score)).toEqual([aliceLeft, 1]);
      }
    },
  );

  it("wait for every phone that may still have been faster", async () => {
    await start();
    await openMat();
    await hearCall();
    const { cardId } = play.match.reading!;
    await vi.advanceTimersByTimeAsync(1_950);
    await touch(aliceId, cardId, 1_950);
    await vi.advanceTimersByTimeAsync(1_700 + LATEST_START_MS - 60 - 1_950);
    await touch(bobId, cardId, 1_700);
    expect((await see()).karuta.outcome).toMatchObject({
      takenById: bobId,
      aheadMs: 250,
    });
  });

  it("have a card sent by itself when nobody chooses", async () => {
    await start();
    await openMat();
    await hearCall();
    const { match } = play;
    const { cardId } = match.reading!;
    const wrong = match.cards.find(({ id }) => id !== cardId)!.id;
    await touch(aliceId, wrong, 900);
    await touch(bobId, null, 1_000);
    await vi.advanceTimersByTimeAsync(RESULT_MS);
    expect((await see()).karuta).toMatchObject({
      phase: "send",
      sending: { playerId: bobId, count: 1 },
    });
    await expect(
      act(aliceId, (karuta) =>
        karuta.send(aliceId, { turn: match.turn, cardId: wrong }),
      ),
    ).rejects.toThrow(ConflictException);
    await vi.advanceTimersByTimeAsync(SEND_MS + 1_000);
    expect(match.players.map(({ score }) => score)).toEqual([9, 7]);
    expect((await see()).karuta.phase).toBe("calm");
  });

  it("play to the end without touching anything, for a draw", async () => {
    await start();
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    const { game, karuta } = await see();
    expect(game).toMatchObject({
      status: "finished",
      endReason: "draw",
      winnerId: null,
    });
    expect(karuta.review!.length).toBeGreaterThanOrEqual(16);
  });

  it("lose their recordings with the match, and keep their records", async () => {
    await start();
    const [pair] = play.match.studies.get(aliceId)!;
    await act(aliceId, (karuta) =>
      karuta.addClip({
        id: "clip",
        pairId: pair.id,
        playerId: aliceId,
        audio: Buffer.alloc(50),
        speechMs: 700,
      }),
    );
    expect((await see(bobId)).karuta.clipIds).toEqual(["clip"]);
    await openMat();
    await hearCall();
    const { cardId, row } = play.match.reading!;
    await touch(aliceId, cardId, 1_234);
    await touch(bobId, null, 0);
    vi.useRealTimers();
    await service.leave(bobId, roomId);
    expect(play.match.clips).toEqual([]);

    await vi.waitFor(async () => {
      const saved = await db
        .select()
        .from(karutaRecords)
        .where(eq(karutaRecords.pairId, row.id));
      const mine = saved.find(({ userId }) => userId === aliceId);
      const theirs = saved.find(({ userId }) => userId === bobId);
      expect(mine).toMatchObject({ reads: 1, takes: 1, bestMs: 1_234 });
      expect(theirs).toMatchObject({ reads: 1, takes: 0, bestMs: null });
    });

    await store.save(play.match, [aliceId]);
    const [again] = await db
      .select()
      .from(karutaRecords)
      .where(eq(karutaRecords.userId, aliceId));
    expect(again).toMatchObject({ reads: 2, takes: 2, bestMs: 1_234 });
  });
});

it("two matches of one person both know what was read before", async () => {
  const carolId = await addUser("Carol");
  vi.useRealTimers();
  const { id: otherRoomId } = await social.openRoomWith(aliceId, carolId);
  await db
    .insert(karutaRecords)
    .values({ userId: aliceId, pairId: "denwa-o-kakeru", reads: 3, takes: 3 });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  await service.invite(aliceId, roomId, "karuta");
  await service.invite(aliceId, otherRoomId, "karuta");
  const answers = [
    [bobId, roomId],
    [carolId, otherRoomId],
  ] as const;
  const load = store.load.bind(store);
  let waiting = 0;
  let open = () => {};
  const bothLoaded = new Promise<void>((resolve) => (open = resolve));
  vi.spyOn(store, "load").mockImplementation(async (ids) => {
    const loaded = await load(ids);
    waiting += 1;
    if (waiting === answers.length) open();
    await bothLoaded;
    return loaded;
  });
  await Promise.all(
    answers.map(([id, room]) => service.answerInvite(id, room, true)),
  );
  for (const [id, room] of answers) {
    await service.playKaruta(id, room, ({ match }) => {
      expect(match.records.get(aliceId)!.size).toBe(1);
    });
  }
});

describe("against a simulated learner", () => {
  async function startWithBot() {
    const [simulatedId] = [...(await social.getVirtualPartners()).keys()];
    const room = await social.openRoomWith(aliceId, simulatedId);
    roomId = room.id;
    await service.invite(aliceId, roomId, "karuta");
    await vi.waitFor(async () => {
      await vi.advanceTimersByTimeAsync(500);
      expect((await see()).game.status).toBe("playing");
    });
    await act(aliceId, (karuta) => {
      play = karuta;
    });
    return simulatedId;
  }

  it("starts at once when the learner is ready, and ends", async () => {
    const botId = await startWithBot();
    await act(aliceId, (karuta) => karuta.ready(aliceId, { phase: "study" }));
    expect((await see()).karuta.phase).toBe("memorize");
    await act(aliceId, (karuta) =>
      karuta.ready(aliceId, { phase: "memorize" }),
    );
    expect((await see()).karuta.phase).toBe("calm");
    await vi.advanceTimersByTimeAsync(8 * 60_000);
    const { game, karuta } = await see();
    expect(game.status).toBe("finished");
    expect(game.winnerId).toBe(botId);
    expect(karuta.review!.some(({ takenById }) => takenById === botId)).toBe(
      true,
    );
    await vi.advanceTimersByTimeAsync(100);
    vi.useRealTimers();
    const saved = await db
      .select()
      .from(karutaRecords)
      .where(eq(karutaRecords.userId, botId));
    expect(saved).toEqual([]);
  });

  it("answers a right touch right away", async () => {
    await startWithBot();
    await act(aliceId, (karuta) => karuta.ready(aliceId, { phase: "study" }));
    await hearCall();
    const { cardId } = play.match.reading!;
    await touch(aliceId, cardId, 101);
    expect((await see()).karuta.outcome).toMatchObject({
      takenById: aliceId,
      cardId,
    });
  });
});

describe("a pair that is kept", () => {
  it("becomes a card with the finished situation as its example", async () => {
    const phrase = activityPhraseSchema.parse(
      await store.keep(aliceId, {
        pairId: "denwa-ni-deru",
        meaningIn: "vi",
      }),
    );
    expect(phrase).toMatchObject({
      id: `karuta-${aliceId}-denwa-ni-deru`,
      text: "電話に出る",
      pronunciation: "でんわにでる",
      meaning: "Nghe máy",
    });
    const [{ start, end }] = phrase.example.spans;
    expect(phrase.example.text.slice(start, end)).toBe("電話に出ない");
    const asked = await store.keep(aliceId, {
      pairId: "osake-ni-you",
      meaningIn: "vi",
    });
    expect(asked.example.text).toBe("顔が真っ赤だよ。もうお酒に酔ったの？");
    const [span] = asked.example.spans;
    expect(asked.example.text.slice(span.start, span.end)).toBe(
      "お酒に酔ったの",
    );
    await expect(
      store.keep(aliceId, { pairId: "nothing", meaningIn: "en" }),
    ).rejects.toThrow(NotFoundException);
  });
});
