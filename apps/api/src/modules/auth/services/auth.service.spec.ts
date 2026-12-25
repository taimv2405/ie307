import type { ConfigService } from "@nestjs/config";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import type { MailService } from "../../../common/services/mail.service.js";
import { createDrizzleConfig } from "../../../config/database.config.js";
import type { Database } from "../../../db/relations.js";
import { AuthService } from "./auth.service.js";

let db: Database;
let service: AuthService;
let accountCount = 0;

async function register() {
  accountCount += 1;
  return service.register({
    email: `learner${accountCount}@example.com`,
    password: "secret123",
    name: "Learner",
  });
}

function answerAsGoogle(profile: {
  sub: string;
  email: string;
  picture?: string;
}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ name: "Learner", ...profile })),
  );
}

beforeAll(async () => {
  const config = {
    get: () => undefined,
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService;
  const options = await createDrizzleConfig(config);
  if (!("db" in options)) throw new Error("Expected an embedded database");
  db = options.db as unknown as Database;
  const mail = {} as unknown as MailService;
  service = new AuthService(db as never, config, mail);
}, 60_000);

afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps the avatar the learner chose when they sign in with Google", async () => {
  const { user } = await register();
  await service.updateProfile(user.id, {
    avatarUrl: "https://example.com/mine.png",
  });
  answerAsGoogle({
    sub: "google-avatar",
    email: user.email,
    picture: "https://example.com/google.png",
  });

  const session = await service.loginWithGoogle({ idToken: "token" });
  expect(session.user).toMatchObject({
    id: user.id,
    avatarUrl: "https://example.com/mine.png",
  });
});

it("finds a Google account again after its email changed", async () => {
  answerAsGoogle({ sub: "google-moved", email: "old@example.com" });
  const before = await service.loginWithGoogle({ idToken: "token" });
  answerAsGoogle({ sub: "google-moved", email: "new@example.com" });

  const after = await service.loginWithGoogle({ idToken: "token" });
  expect(after.user.id).toBe(before.user.id);
});
