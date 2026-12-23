import { describe, expect, it } from "vitest";
import {
  generateResetCode,
  hashPassword,
  hashResetCode,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyPassword,
  verifyRefreshToken,
} from "./auth.crypto.js";

describe("auth.crypto", () => {
  const accessSecret = "test-access-secret";
  const refreshSecret = "test-refresh-secret";

  it("hashes and verifies passwords with scrypt", async () => {
    const hash = await hashPassword("secret123");
    expect(hash).toContain(":");
    await expect(verifyPassword("secret123", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong", hash)).resolves.toBe(false);
  });

  it("separates access tokens and refresh tokens strictly", () => {
    const access = signAccessToken(
      {
        sub: 42,
        email: "learner@example.com",
        name: "Learner",
        role: "learner",
        provider: "email",
      },
      accessSecret,
    );
    const refresh = signRefreshToken(
      {
        sub: 42,
        role: "learner",
        jti: "token-1",
        familyId: "family-1",
      },
      refreshSecret,
    );

    const parsedAccess = verifyAccessToken(access.token, accessSecret);
    expect(parsedAccess?.sub).toBe(42);
    expect(parsedAccess?.type).toBe("access");

    const parsedRefresh = verifyRefreshToken(refresh.token, refreshSecret);
    expect(parsedRefresh?.sub).toBe(42);
    expect(parsedRefresh?.familyId).toBe("family-1");
    expect(parsedRefresh?.type).toBe("refresh");

    // Cross-type tokens must fail verification even if secrets matched
    expect(verifyAccessToken(refresh.token, refreshSecret)).toBeNull();
    expect(verifyRefreshToken(access.token, accessSecret)).toBeNull();
  });

  it("rejects expired or tampered tokens", () => {
    const expired = signAccessToken(
      {
        sub: 1,
        email: "a@b.com",
        name: "A",
        role: "admin",
        provider: "google",
      },
      accessSecret,
      -10,
    );
    expect(verifyAccessToken(expired.token, accessSecret)).toBeNull();

    const valid = signAccessToken(
      {
        sub: 1,
        email: "a@b.com",
        name: "A",
        role: "admin",
        provider: "google",
      },
      accessSecret,
      60,
    );
    expect(verifyAccessToken(`${valid.token}x`, accessSecret)).toBeNull();
  });

  it("generates 6-digit reset codes and scopes their hashes by userId", () => {
    const code = generateResetCode();
    expect(code).toMatch(/^\d{6}$/);
    expect(hashResetCode(1, code)).toBe(hashResetCode(1, ` ${code} `));
    expect(hashResetCode(1, code)).not.toBe(hashResetCode(2, code));
  });
});
