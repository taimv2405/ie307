import { UnauthorizedException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { eq } from "drizzle-orm";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import type { MailService } from "../../../common/services/mail.service.js";
import { createDrizzleConfig } from "../../../config/database.config.js";
import type { Database } from "../../../db/relations.js";
import { passwordResetTokens, users } from "../../../db/schema.js";
import { verifyAccessToken } from "../utils/auth.crypto.js";
import { AuthService } from "./auth.service.js";

let db: Database;
let service: AuthService;
let sentCode = "";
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
  name?: string;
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
  const mail = {
    isSmtpConfigured: () => true,
    sendPasswordResetCode: async ({ code }: { code: string }) => {
      sentCode = code;
      return { delivered: true };
    },
  } as unknown as MailService;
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

it("counts every wrong code, also when they arrive together", async () => {
  const { user } = await register();
  await service.forgotPassword({ email: user.email });
  const wrong = sentCode === "111111" ? "222222" : "111111";

  await Promise.allSettled(
    Array.from({ length: 5 }, () =>
      service.verifyResetCode({ email: user.email, code: wrong }),
    ),
  );
  const [token] = await db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.userId, user.id));
  expect(token.attempts).toBe(5);
  await expect(
    service.verifyResetCode({ email: user.email, code: sentCode }),
  ).rejects.toThrow(UnauthorizedException);
});

it("rotates a refresh token only once, also when used twice together", async () => {
  const { refreshToken } = await register();
  const results = await Promise.allSettled([
    service.refresh({ refreshToken }),
    service.refresh({ refreshToken }),
  ]);
  expect(results.map(({ status }) => status).toSorted()).toEqual([
    "fulfilled",
    "rejected",
  ]);
});

it("creates one account when the form is sent twice together", async () => {
  const form = {
    email: "twice@example.com",
    password: "secret123",
    name: "Learner",
  };
  const results = await Promise.allSettled([
    service.register(form),
    service.register(form),
  ]);
  const refused = results.find(({ status }) => status === "rejected");
  expect(refused).toMatchObject({ reason: { status: 409 } });
  expect(
    await db.select().from(users).where(eq(users.email, form.email)),
  ).toHaveLength(1);
});

it("ends only the other sessions when the password changes", async () => {
  const { user, accessToken, refreshToken } = await register();
  const other = await service.login({
    email: user.email,
    password: "secret123",
  });
  const claims = verifyAccessToken(accessToken, "ie307-dev-jwt-secret");
  await service.changePassword(
    user.id,
    { currentPassword: "secret123", newPassword: "secret456" },
    claims?.familyId,
  );

  await expect(
    service.refresh({ refreshToken: other.refreshToken }),
  ).rejects.toThrow(UnauthorizedException);
  await expect(service.refresh({ refreshToken })).resolves.toMatchObject({
    user: { id: user.id },
  });
});

it("uses one account when a first Google sign-in is sent twice together", async () => {
  answerAsGoogle({ sub: "google-twice", email: "g-twice@example.com" });
  const [first, second] = await Promise.all([
    service.loginWithGoogle({ idToken: "token" }),
    service.loginWithGoogle({ idToken: "token" }),
  ]);
  expect(second.user.id).toBe(first.user.id);
});

it("resets the password only once per code, also when sent twice together", async () => {
  const { user } = await register();
  await service.forgotPassword({ email: user.email });
  const reset = (newPassword: string) =>
    service.resetPassword({ email: user.email, code: sentCode, newPassword });

  const results = await Promise.allSettled([
    reset("secret-a"),
    reset("secret-b"),
  ]);
  expect(results.map(({ status }) => status).toSorted()).toEqual([
    "fulfilled",
    "rejected",
  ]);
});

it("stops sending reset codes to an account that asked for too many", async () => {
  const { user } = await register();
  const { user: other } = await register();
  for (let count = 0; count < 5; count += 1) {
    await service.forgotPassword({ email: user.email });
  }
  const lastCode = sentCode;

  await expect(
    service.forgotPassword({ email: user.email }),
  ).rejects.toMatchObject({ status: 429 });
  expect(sentCode).toBe(lastCode);
  await expect(
    service.verifyResetCode({ email: user.email, code: lastCode }),
  ).resolves.toEqual({ valid: true });
  await service.forgotPassword({ email: other.email });
});

it("refuses a name at sign-up that the profile would refuse later", async () => {
  const signUp = (email: string, name: string) =>
    service.register({ email, password: "secret123", name });

  await expect(
    signUp("long@example.com", "L".repeat(81)),
  ).rejects.toMatchObject({ status: 400 });
  const { user } = await signUp("fits@example.com", "L".repeat(80));
  await expect(
    service.updateProfile(user.id, { name: user.name, avatarUrl: null }),
  ).resolves.toMatchObject({ name: user.name });
});

it("shortens a long Google name so the profile can still be edited", async () => {
  answerAsGoogle({
    sub: "google-long",
    email: "g-long@example.com",
    name: "L".repeat(120),
  });
  const { user } = await service.loginWithGoogle({ idToken: "token" });
  await expect(
    service.updateProfile(user.id, { name: user.name }),
  ).resolves.toMatchObject({ id: user.id });
});
