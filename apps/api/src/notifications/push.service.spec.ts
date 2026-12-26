import type { ConfigService } from "@nestjs/config";
import { eq } from "drizzle-orm";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { pushTokens, users } from "../db/schema.js";
import { type PushContent, PushService } from "./push.service.js";

let db: Database;
let service: PushService;
let aliceId: number;
let bobId: number;

const content: PushContent = {
  kind: "messages",
  title: "Bob",
  body: { en: "Sent a sticker", vi: "Đã gửi một nhãn dán" },
  data: { roomId: "room-1" },
};

beforeAll(async () => {
  const options = await createDrizzleConfig({
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService);
  if (!("db" in options)) throw new Error("Expected embedded PGlite DB");
  db = options.db as unknown as Database;
  service = new PushService(db);
  const rows = await db
    .insert(users)
    .values([
      { email: "push1@example.com", name: "Alice" },
      { email: "push2@example.com", name: "Bob" },
    ])
    .returning({ id: users.id });
  [aliceId, bobId] = rows.map(({ id }) => id);
}, 60_000);

afterEach(async () => {
  vi.unstubAllGlobals();
  await db.delete(pushTokens);
});

function stubFetch(data: unknown[]) {
  const fetchMock = vi.fn(() => Promise.resolve(Response.json({ data })));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

it("writes to each phone in its language", async () => {
  await service.register(aliceId, {
    token: "ExponentPushToken[a]",
    language: "vi",
    muted: [],
  });
  await service.register(aliceId, {
    token: "ExponentPushToken[b]",
    language: "en",
    muted: [],
  });
  const fetchMock = stubFetch([{ status: "ok" }, { status: "ok" }]);

  await service.send(aliceId, content);

  const [, request] = fetchMock.mock.calls[0] as unknown as [
    string,
    { body: string },
  ];
  const sent = JSON.parse(request.body) as { to: string; body: string }[];
  expect(Object.fromEntries(sent.map(({ to, body }) => [to, body]))).toEqual({
    "ExponentPushToken[a]": "Đã gửi một nhãn dán",
    "ExponentPushToken[b]": "Sent a sticker",
  });
  expect(sent[0]).toMatchObject({ title: "Bob", data: { roomId: "room-1" } });
});

it("moves a phone to whoever signed in last, and only they can remove it", async () => {
  const token = "ExponentPushToken[shared]";
  await service.register(aliceId, { token, language: "vi", muted: [] });
  await service.register(bobId, { token, language: "vi", muted: [] });
  const fetchMock = stubFetch([{ status: "ok" }]);

  await service.send(aliceId, content);
  expect(fetchMock).not.toHaveBeenCalled();

  await service.unregister(aliceId, token);
  await service.send(bobId, content);
  expect(fetchMock).toHaveBeenCalledTimes(1);

  await service.unregister(bobId, token);
  await service.send(bobId, content);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("forgets phones that removed the app and survives a failing service", async () => {
  const token = "ExponentPushToken[old]";
  await service.register(aliceId, { token, language: "en", muted: [] });
  stubFetch([{ status: "error", details: { error: "DeviceNotRegistered" } }]);
  await service.send(aliceId, content);
  expect(
    await db.select().from(pushTokens).where(eq(pushTokens.token, token)),
  ).toEqual([]);

  await service.register(aliceId, { token, language: "en", muted: [] });
  vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
  await expect(service.send(aliceId, content)).resolves.toBeUndefined();
});

it("leaves out the phones that turned this kind off", async () => {
  const phone = { language: "vi" as const };
  await service.register(aliceId, {
    ...phone,
    token: "ExponentPushToken[quiet]",
    muted: ["messages", "climb"],
  });
  await service.register(aliceId, {
    ...phone,
    token: "ExponentPushToken[loud]",
    muted: ["climb"],
  });
  const fetchMock = stubFetch([{ status: "ok" }]);

  await service.send(aliceId, content);
  const [, request] = fetchMock.mock.calls[0] as unknown as [
    string,
    { body: string },
  ];
  expect(
    (JSON.parse(request.body) as { to: string }[]).map(({ to }) => to),
  ).toEqual(["ExponentPushToken[loud]"]);

  await service.send(aliceId, { ...content, kind: "climb" });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
