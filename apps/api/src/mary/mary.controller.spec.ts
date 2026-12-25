import type { ExecutionContext, INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { AuthGuard } from "../common/guards/auth.guard.js";
import { MaryController } from "./mary.controller.js";
import { MaryService } from "./mary.service.js";

const GAME = "00000000-0000-4000-8000-000000000000";
const PATH = "/social/rooms/room/mary";
const FIELDS = {
  gameId: GAME,
  round: "2",
  placeId: "policeBox",
  durationMs: "4000",
  heard: "もしもし私メリー今交番にいるの\n今交番にいるの",
};

const mary = {
  whisper: vi.fn(() => Promise.resolve({ ok: true })),
  getRecording: vi.fn(() =>
    Promise.resolve({ mimeType: "audio/wav", audio: Buffer.from("sound") }),
  ),
  getBackground: vi.fn(() => Promise.resolve(Buffer.from("place"))),
  answerInvite: vi.fn(() => Promise.resolve({ ok: true })),
};
let app: INestApplication<App>;

beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [MaryController],
    providers: [{ provide: MaryService, useValue: mary }],
  })
    .overrideGuard(AuthGuard)
    .useValue({
      canActivate: (context: ExecutionContext) => {
        context.switchToHttp().getRequest<{ user: object }>().user = { sub: 7 };
        return true;
      },
    })
    .compile();
  app = module.createNestApplication();
  await app.init();
});
afterAll(() => app.close());
beforeEach(() => vi.clearAllMocks());

function upload(size: number, fields: Record<string, string> = FIELDS) {
  const sent = request(app.getHttpServer()).post(`${PATH}/whisper`);
  for (const [name, value] of Object.entries(fields)) sent.field(name, value);
  return size > 0 ? sent.attach("audio", Buffer.alloc(size), "a.wav") : sent;
}

it("takes a whisper with everything that was heard", async () => {
  await upload(1_000).expect(200);
  expect(mary.whisper).toHaveBeenCalledWith(
    7,
    "room",
    {
      gameId: GAME,
      round: 2,
      placeId: "policeBox",
      durationMs: 4_000,
      heard: ["もしもし私メリー今交番にいるの", "今交番にいるの"],
    },
    expect.any(Buffer),
  );
});

it("refuses a whisper that is too big, too long, empty or for no place", async () => {
  await upload(601 * 1024).expect(413);
  await upload(1_000, { ...FIELDS, durationMs: "13000" }).expect(400);
  await upload(1_000, { ...FIELDS, placeId: "moon" }).expect(400);
  await upload(1_000, { ...FIELDS, heard: "" }).expect(400);
  await upload(0).expect(400);
  expect(mary.whisper).not.toHaveBeenCalled();
});

it("sends sounds that say nothing about the place", async () => {
  const background = await request(app.getHttpServer())
    .get(`${PATH}/${GAME}/calls/2/background`)
    .expect(200)
    .expect("cache-control", "no-store")
    .expect("content-type", "audio/mp4");
  expect(background.headers["content-disposition"]).toBeUndefined();
  expect(mary.getBackground).toHaveBeenCalledWith(7, "room", {
    gameId: GAME,
    round: 2,
  });
  await request(app.getHttpServer())
    .get(`${PATH}/${GAME}/calls/2/recording`)
    .expect(200)
    .expect("content-type", "audio/wav");
  await request(app.getHttpServer())
    .get(`${PATH}/not-a-game/calls/2/recording`)
    .expect(400);
});

it("needs a choice of who calls to accept an invitation", async () => {
  const answer = (body: object) =>
    request(app.getHttpServer()).post(`${PATH}/answer`).send(body);
  await answer({ accept: true }).expect(400);
  await answer({ accept: true, haunting: "cat" }).expect(200);
  await answer({ accept: false }).expect(200);
});
