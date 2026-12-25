import {
  getMaryLine,
  type MaryPlaceId,
  type MaryState,
  maryStateSchema,
  NO_MATCH_FILTERS,
  type SocialWsEvent,
} from "@ie307/contracts";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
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
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { gameResults, maryGames, maryRecordings, users } from "../db/schema.js";
import { PushService } from "../notifications/push.service.js";
import { SocialService } from "../social/social.service.js";
import { SocialRealtimeHub } from "../social/ws-hub.js";
import { MaryService } from "./mary.service.js";

let db: Database;
let hub: SocialRealtimeHub;
let social: SocialService;
let push: PushService;
let service: MaryService;
let aliceId: number;
let bobId: number;
let roomId: string;
let userSeq = 0;

const GRACE_MS = 1_500;

function toWav(ms: number, fill = 1): Buffer {
  const length = Math.round((ms / 1_000) * 32_000);
  const wav = Buffer.alloc(44 + length, fill);
  wav.write("RIFF", 0, "ascii");
  wav.writeUInt32LE(36 + length, 4);
  wav.write("WAVEfmt ", 8, "ascii");
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(16_000, 24);
  wav.writeUInt32LE(32_000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36, "ascii");
  wav.writeUInt32LE(length, 40);
  return wav;
}

async function addUser(name: string) {
  userSeq += 1;
  const [row] = await db
    .insert(users)
    .values({ email: `mary${userSeq}@example.com`, name })
    .returning({ id: users.id });
  return row.id;
}

async function openRoom(firstId: number, secondId: number) {
  await social.joinMatch(firstId, { filters: NO_MATCH_FILTERS });
  const { room } = await social.joinMatch(secondId, {
    filters: NO_MATCH_FILTERS,
  });
  return room!.id;
}

async function startService() {
  const next = new MaryService(db, hub, social, push);
  await next.onModuleInit();
  return next;
}

async function restart(whileDown = 0) {
  service.onModuleDestroy();
  vi.setSystemTime(Date.now() + whileDown);
  service = await startService();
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
  social = new SocialService(db, hub, push);
  social.onModuleInit();
}, 60_000);

afterAll(() => {
  social.onModuleDestroy();
});

beforeEach(async () => {
  aliceId = await addUser("Alice");
  bobId = await addUser("Bob");
  roomId = await openRoom(aliceId, bobId);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  service = await startService();
});

afterEach(() => {
  service.onModuleDestroy();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const read = async (userId = aliceId) =>
  (await service.getRoomGame(userId, roomId)).game!;

async function start(pace: MaryState["pace"] = "live") {
  await service.invite(aliceId, roomId, { pace, haunting: "ghost" });
  await service.answerInvite(bobId, roomId, { accept: true, haunting: "cat" });
  return read();
}

const toAt = ({ id, round }: MaryState) => ({ gameId: id, round });

async function placeBoth() {
  for (const userId of [aliceId, bobId]) {
    const game = await read(userId);
    await service.place(userId, roomId, {
      ...toAt(game),
      placeId: game.me.hand![0],
    });
  }
  return read();
}

async function guess(userId: number, isRight: boolean) {
  const mine = await read(userId);
  const other = await read(userId === aliceId ? bobId : aliceId);
  const truth = other.me.placed!.placeId;
  const placeId = isRight
    ? truth
    : mine.me.call!.candidateIds.find((id) => id !== truth)!;
  return service.guess(userId, roomId, { ...toAt(mine), placeId });
}

async function toLooking() {
  for (let round = 1; round <= 5; round += 1) {
    await placeBoth();
    await guess(aliceId, false);
    const game = await guess(bobId, true);
    if (game.phase === "result") {
      for (const userId of [aliceId, bobId]) {
        await service.markSeen(userId, roomId, {
          ...toAt(game),
          isEnd: false,
        });
      }
    }
  }
  return read();
}

function whisper(
  userId: number,
  game: MaryState,
  placeId: MaryPlaceId,
  changes: { heard?: string[]; audio?: Buffer; durationMs?: number } = {},
) {
  return service.whisper(
    userId,
    roomId,
    {
      ...toAt(game),
      placeId,
      durationMs: changes.durationMs ?? 4_000,
      heard: changes.heard ?? [getMaryLine("ghost", placeId).text],
    },
    changes.audio ?? toWav(4_000),
  );
}

async function wait(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
}

describe("an invitation", () => {
  it("starts a game with both choices once it is accepted", async () => {
    const send = vi.spyOn(hub, "sendToUser");
    const invited = await service.invite(aliceId, roomId, {
      pace: "live",
      haunting: "cat",
    });
    expect(maryStateSchema.parse(invited)).toMatchObject({
      status: "invited",
      invitedById: aliceId,
      endsInMs: 60_000,
    });
    expect((await service.getMyGames(bobId)).games).toHaveLength(1);

    const playing = await service.answerInvite(bobId, roomId, {
      accept: true,
      haunting: "ghost",
    });
    expect(playing).toMatchObject({
      status: "playing",
      round: 1,
      phase: "placing",
      me: { id: bobId, haunting: "ghost", distance: 5 },
      partner: { id: aliceId, haunting: "cat", distance: 5 },
    });
    expect(playing.revision).toBeGreaterThan(invited.revision);
    const events = send.mock.calls.filter(
      ([, event]) => event.type === "mary",
    ) as [number, Extract<SocialWsEvent, { type: "mary" }>][];
    expect(events).toHaveLength(4);
    for (const [userId, { game }] of events) expect(game.me.id).toBe(userId);
    await expect(
      service.invite(aliceId, roomId, { pace: "slow", haunting: "ghost" }),
    ).rejects.toThrow(ConflictException);
  });

  it("can be declined, taken back or run out", async () => {
    const invite = () =>
      service.invite(aliceId, roomId, { pace: "live", haunting: "ghost" });
    await invite();
    const declined = await service.answerInvite(bobId, roomId, {
      accept: false,
    });
    expect(declined.status).toBe("cancelled");
    expect((await service.getRoomGame(bobId, roomId)).game).toBeNull();

    await invite();
    const takenBack = await service.answerInvite(aliceId, roomId, {
      accept: true,
      haunting: "ghost",
    });
    expect(takenBack.status).toBe("cancelled");

    await invite();
    vi.setSystemTime(Date.now() + 60_000 + GRACE_MS);
    expect((await service.getRoomGame(bobId, roomId)).game).toBeNull();
    await expect(
      service.answerInvite(bobId, roomId, { accept: true, haunting: "ghost" }),
    ).rejects.toThrow(NotFoundException);
  });

  it("counts as accepted when both ask for the same pace, and is replaced otherwise", async () => {
    await service.invite(aliceId, roomId, { pace: "live", haunting: "ghost" });
    const replaced = await service.invite(bobId, roomId, {
      pace: "slow",
      haunting: "ghost",
    });
    expect(replaced).toMatchObject({ status: "invited", invitedById: bobId });
    const playing = await service.invite(aliceId, roomId, {
      pace: "slow",
      haunting: "cat",
    });
    expect(playing).toMatchObject({
      status: "playing",
      pace: "slow",
      me: { haunting: "cat" },
    });
  });

  it("leaves one game when both invite at once", async () => {
    await Promise.all(
      [aliceId, bobId].map((userId) =>
        service.invite(userId, roomId, { pace: "live", haunting: "ghost" }),
      ),
    );
    const rows = await db
      .select()
      .from(maryGames)
      .where(eq(maryGames.roomId, roomId));
    expect(rows.map(({ status }) => status)).toEqual(["playing"]);
  });

  it("reaches a partner who is away, and no stranger", async () => {
    const send = vi.spyOn(push, "send").mockResolvedValue();
    await service.invite(aliceId, roomId, { pace: "live", haunting: "ghost" });
    expect(send).toHaveBeenCalledWith(
      bobId,
      expect.objectContaining({ title: "Alice", roomId }),
    );
    const strangerId = await addUser("Charlie");
    await expect(service.getRoomGame(strangerId, roomId)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      service.answerInvite(strangerId, roomId, {
        accept: true,
        haunting: "ghost",
      }),
    ).rejects.toThrow(ForbiddenException);
    expect((await service.getMyGames(strangerId)).games).toEqual([]);
  });
});

describe("a round", () => {
  it("goes from placing to answering to the result to the next round", async () => {
    await start();
    expect((await placeBoth()).phase).toBe("answering");
    const answered = await guess(aliceId, true);
    expect(answered).toMatchObject({
      phase: "answering",
      me: { score: 1, distance: 5, call: null },
      partner: { isReady: false },
    });
    expect(await guess(bobId, false)).toMatchObject({
      phase: "result",
      endsInMs: 8_000,
      me: { distance: 4 },
    });
    await wait(8_000 + GRACE_MS);
    await vi.waitFor(async () =>
      expect(await read()).toMatchObject({ round: 2, phase: "placing" }),
    );
  });

  it("takes one move from each player, however often it is sent", async () => {
    const game = await start();
    const [first, second] = game.me.hand!;
    const moves = await Promise.allSettled(
      [first, second, first].map((placeId) =>
        service.place(aliceId, roomId, { ...toAt(game), placeId }),
      ),
    );
    expect(moves.map(({ status }) => status).sort()).toEqual([
      "fulfilled",
      "rejected",
      "rejected",
    ]);
    expect((await read()).phase).toBe("placing");

    const theirs = await read(bobId);
    await service.place(bobId, roomId, {
      ...toAt(theirs),
      placeId: theirs.me.hand![0],
    });
    const { me } = await read();
    const guesses = await Promise.allSettled(
      me.call!.candidateIds.map((placeId) =>
        service.guess(aliceId, roomId, { ...toAt(game), placeId }),
      ),
    );
    expect(guesses.filter(({ status }) => status === "fulfilled")).toHaveLength(
      1,
    );
    expect((await read()).me.calls).toHaveLength(1);
  });

  it("loses nothing when both players move at the same time", async () => {
    const mine = await start();
    const theirs = await read(bobId);
    await Promise.all([
      service.place(aliceId, roomId, {
        ...toAt(mine),
        placeId: mine.me.hand![1],
      }),
      service.place(bobId, roomId, {
        ...toAt(theirs),
        placeId: theirs.me.hand![2],
      }),
    ]);
    expect((await read()).me.placed?.placeId).toBe(mine.me.hand![1]);
    expect((await read(bobId)).me.placed?.placeId).toBe(theirs.me.hand![2]);
    await Promise.all([guess(aliceId, true), guess(bobId, true)]);
    expect(await read()).toMatchObject({
      phase: "result",
      me: { score: 1 },
      partner: { score: 1 },
    });
  });

  it("refuses moves for another phase, round, game or place", async () => {
    const game = await start();
    const at = toAt(game);
    const [placeId] = game.me.hand!;
    const conflict = async (move: Promise<unknown>) =>
      expect(move).rejects.toThrow(ConflictException);
    await conflict(service.guess(aliceId, roomId, { ...at, placeId }));
    await conflict(service.listen(aliceId, roomId, at));
    await conflict(service.turnAround(aliceId, roomId, at));
    await conflict(
      service.place(aliceId, roomId, { ...at, round: 2, placeId }),
    );
    await conflict(
      service.place(aliceId, roomId, { ...at, placeId: "kitchen" }),
    );
    await expect(
      service.place(aliceId, roomId, {
        ...at,
        gameId: "00000000-0000-4000-8000-000000000000",
        placeId,
      }),
    ).rejects.toThrow(NotFoundException);
  });
});

describe("the place of a call", () => {
  it("is in nothing that is sent before the answer", async () => {
    const send = vi.spyOn(hub, "sendToUser");
    const game = await start();
    const theirs = await read(bobId);
    const truth = theirs.me.hand![0];
    await service.place(bobId, roomId, { ...toAt(theirs), placeId: truth });
    await service.place(aliceId, roomId, {
      ...toAt(game),
      placeId: game.me.hand![0],
    });
    const at = toAt(game);
    const responses = [
      await read(),
      await service.listen(aliceId, roomId, at),
      (await service.getMyGames(aliceId)).games[0],
      ...send.mock.calls.flatMap(([userId, event]) =>
        userId === aliceId && event.type === "mary" ? [event.game] : [],
      ),
    ];
    expect(responses.length).toBeGreaterThan(5);
    for (const { me, partner } of responses) {
      expect(me.calls).toEqual([]);
      expect(partner.calls).toEqual([]);
      expect(
        me.map.every(({ places }) => places.every(({ isKnown }) => !isKnown)),
      ).toBe(true);
      const mentions = JSON.stringify([
        { ...me, map: null, hand: null, placed: null, call: null },
        { ...partner, map: null },
      ]);
      expect(mentions).not.toContain(truth);
    }
    const { text } = await service.getLine(aliceId, roomId, at);
    expect(text).toBe(getMaryLine("ghost", truth).text);
  });

  it("is told by the line only while answering a machine voice", async () => {
    const game = await start();
    const at = toAt(game);
    await expect(service.getLine(aliceId, roomId, at)).rejects.toThrow(
      ConflictException,
    );
    await expect(service.getBackground(aliceId, roomId, at)).rejects.toThrow(
      NotFoundException,
    );
    const theirs = await read(bobId);
    await whisper(bobId, theirs, theirs.me.hand![0]);
    await expect(service.getRecording(aliceId, roomId, at)).rejects.toThrow(
      NotFoundException,
    );
    await service.place(aliceId, roomId, {
      ...at,
      placeId: game.me.hand![0],
    });
    await expect(service.getLine(aliceId, roomId, at)).rejects.toThrow(
      ConflictException,
    );
    await guess(bobId, true);
    await expect(service.getLine(bobId, roomId, at)).rejects.toThrow(
      ConflictException,
    );
  });
});

describe("a whisper", () => {
  it("reaches only the one who is called, and only while the game runs", async () => {
    const audio = toWav(3_000, 7);
    const game = await start();
    await whisper(aliceId, game, game.me.hand![0], { audio });
    const theirs = await read(bobId);
    await service.place(bobId, roomId, {
      ...toAt(theirs),
      placeId: theirs.me.hand![0],
    });
    const at = toAt(game);
    expect((await read(bobId)).me.call?.isRecording).toBe(true);
    const recording = await service.getRecording(bobId, roomId, at);
    expect(recording.mimeType).toBe("audio/wav");
    expect(Buffer.from(recording.audio).equals(audio)).toBe(true);

    await expect(service.getRecording(aliceId, roomId, at)).rejects.toThrow(
      NotFoundException,
    );
    const strangerId = await addUser("Charlie");
    await expect(service.getRecording(strangerId, roomId, at)).rejects.toThrow(
      ForbiddenException,
    );
    const otherRoomId = await openRoom(strangerId, await addUser("Dora"));
    await expect(
      service.getRecording(strangerId, otherRoomId, at),
    ).rejects.toThrow(NotFoundException);

    await service.leave(aliceId, roomId);
    await expect(service.getRecording(bobId, roomId, at)).rejects.toThrow(
      NotFoundException,
    );
    expect(
      await db
        .select()
        .from(maryRecordings)
        .where(eq(maryRecordings.gameId, game.id)),
    ).toEqual([]);
  });

  it("has to be the line, in a known format and not too long", async () => {
    const game = await start();
    const [placeId, otherId] = game.me.hand!;
    const refused = async (move: Promise<unknown>) =>
      expect(move).rejects.toThrow(BadRequestException);
    await refused(whisper(aliceId, game, placeId, { heard: ["ばか"] }));
    await refused(
      whisper(aliceId, game, placeId, {
        heard: [getMaryLine("ghost", otherId).text],
      }),
    );
    await refused(
      whisper(aliceId, game, placeId, { audio: Buffer.from("not a sound") }),
    );
    await refused(whisper(aliceId, game, placeId, { audio: toWav(14_000) }));
    expect((await read()).me.placed).toBeNull();
    await whisper(aliceId, game, placeId);
    await expect(whisper(aliceId, game, placeId)).rejects.toThrow(
      ConflictException,
    );
  });
});

describe("the end", () => {
  it("is saved for the record, once", async () => {
    await start();
    const game = await toLooking();
    const at = toAt(game);
    const opened = await service.turnAround(aliceId, roomId, at);
    expect(opened.me.look).toMatchObject({
      status: "searching",
      endsInMs: 8_000,
    });
    const over = await service.finishLook(aliceId, roomId, {
      ...at,
      heading: 0,
    });
    expect(over).toMatchObject({
      status: "finished",
      winnerId: bobId,
      endReason: "caught",
    });
    await expect(
      service.finishLook(aliceId, roomId, { ...at, heading: 180 }),
    ).rejects.toThrow(ConflictException);
    const results = await db
      .select()
      .from(gameResults)
      .where(eq(gameResults.roomId, roomId));
    expect(results).toEqual([
      expect.objectContaining({
        kind: "mary",
        winnerId: bobId,
        endReason: "won",
        playerAScore: 0,
        playerBScore: 5,
      }),
    ]);
    await service.markSeen(aliceId, roomId, { ...at, isEnd: true });
    expect((await read()).me.hasSeenEnd).toBe(true);
    expect((await read(bobId)).me.hasSeenEnd).toBe(false);
  });

  it("goes on when she was found in time", async () => {
    await start();
    const at = toAt(await toLooking());
    const { me } = await service.turnAround(aliceId, roomId, at);
    const saved = await service.finishLook(aliceId, roomId, {
      ...at,
      heading: me.look!.angle,
    });
    expect(saved).toMatchObject({
      status: "playing",
      phase: "result",
      me: { distance: 1, hasRescue: false, look: { status: "saved" } },
    });
  });

  it("is a win for the one who stays when the other leaves or closes the chat", async () => {
    await start();
    expect(await service.leave(aliceId, roomId)).toMatchObject({
      winnerId: bobId,
      endReason: "left",
    });
    await start("slow");
    await social.closeRoom(bobId, roomId);
    await vi.waitFor(async () =>
      expect(await read()).toMatchObject({
        status: "finished",
        winnerId: aliceId,
        endReason: "left",
      }),
    );
    await expect(
      service.invite(aliceId, roomId, { pace: "live", haunting: "ghost" }),
    ).rejects.toThrow(BadRequestException);
  });
});

describe("a restart of the server", () => {
  it("keeps the game and its clock in every phase", async () => {
    await service.invite(aliceId, roomId, { pace: "live", haunting: "ghost" });
    await restart(10_000);
    expect(await read()).toMatchObject({ status: "invited", endsInMs: 50_000 });
    await service.answerInvite(bobId, roomId, {
      accept: true,
      haunting: "cat",
    });

    const before = await read();
    await restart(10_000);
    expect(await read()).toEqual({ ...before, endsInMs: 65_000 });
    await wait(65_000 + GRACE_MS);
    await vi.waitFor(async () =>
      expect((await read()).phase).toBe("answering"),
    );

    await restart(5_000);
    await wait(55_000 + GRACE_MS);
    await vi.waitFor(async () =>
      expect(await read()).toMatchObject({
        phase: "result",
        me: { distance: 4 },
        partner: { distance: 4 },
      }),
    );

    await restart(1_000);
    await wait(7_000 + GRACE_MS);
    await vi.waitFor(async () =>
      expect(await read()).toMatchObject({ round: 2, phase: "placing" }),
    );
  });

  it("settles what ran out in the meantime", async () => {
    await start("slow");
    await restart(13 * 60 * 60_000);
    await wait(0);
    await vi.waitFor(async () =>
      expect((await read()).phase).toBe("answering"),
    );
    expect((await read()).endsInMs).toBeGreaterThan(11.9 * 60 * 60_000);
  });

  it("goes on while somebody looks behind", async () => {
    await start();
    const at = toAt(await toLooking());
    await service.turnAround(aliceId, roomId, at);
    await restart(3_000);
    expect((await read()).me.look?.endsInMs).toBe(5_000);
    await wait(5_000 + GRACE_MS);
    await vi.waitFor(async () =>
      expect(await read()).toMatchObject({
        status: "finished",
        winnerId: bobId,
      }),
    );
  });

  it("does not wait for its timer when somebody looks", async () => {
    await start();
    service.onModuleDestroy();
    vi.setSystemTime(Date.now() + 75_000 + GRACE_MS);
    expect((await read()).phase).toBe("answering");
    expect((await service.getMyGames(aliceId)).games).toHaveLength(1);
  });
});

describe("what is told while the app is away", () => {
  it("is the call, and the turn in the slow pace", async () => {
    const send = vi.spyOn(push, "send").mockResolvedValue();
    await start("slow");
    await vi.waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        aliceId,
        expect.objectContaining({ title: "Bob", mary: "news" }),
      ),
    );
    send.mockClear();
    await placeBoth();
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(send).toHaveBeenCalledWith(
      aliceId,
      expect.objectContaining({ title: "メリー", mary: "call", roomId }),
    );
    expect(send).toHaveBeenCalledWith(
      bobId,
      expect.objectContaining({ title: "タマ", mary: "call" }),
    );
  });

  it("is nothing for somebody who has the app open", async () => {
    const send = vi.spyOn(push, "send").mockResolvedValue();
    vi.spyOn(hub, "isUserLooking").mockReturnValue(true);
    await start("slow");
    await placeBoth();
    expect(send).not.toHaveBeenCalled();
  });
});

describe("a simulated learner", () => {
  it("accepts and plays without anybody's help", async () => {
    vi.useRealTimers();
    const { rooms } = await social.getRooms(aliceId);
    expect(rooms.length).toBeGreaterThan(0);
    let partnerId = -1;
    await vi.waitFor(async () => {
      const all = await db.select().from(users);
      partnerId = all.find(({ id }) => social.isVirtualPartner(id))?.id ?? -1;
      expect(partnerId).toBeGreaterThan(0);
    });
    const { chatRooms } = await import("../db/schema.js");
    const id = "11111111-1111-4111-8111-111111111111";
    await db.insert(chatRooms).values({
      id,
      userAId: aliceId,
      userBId: partnerId,
      topicPromptJp: "a",
      topicPromptVi: "a",
      topicPromptEn: "a",
    });
    roomId = id;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    await service.invite(aliceId, roomId, { pace: "live", haunting: "ghost" });
    await restart(500);
    await wait(2_000);
    await vi.waitFor(async () => expect((await read()).phase).toBe("placing"));
    await wait(25_000);
    await vi.waitFor(async () =>
      expect((await read()).partner.isReady).toBe(true),
    );
    const game = await read();
    await service.place(aliceId, roomId, {
      ...toAt(game),
      placeId: game.me.hand![0],
    });
    await wait(29_000);
    await vi.waitFor(async () =>
      expect((await read()).partner.isReady).toBe(true),
    );
    expect((await read()).partner.calls).toHaveLength(1);
  });
});
