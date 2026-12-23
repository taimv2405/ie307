import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import type {
  AccessTokenPayload,
  RefreshTokenPayload,
} from "../../../common/types/auth.types.js";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export const DEFAULT_ACCESS_TTL_SECONDS = 60 * 15; // 15 minutes
export const DEFAULT_REFRESH_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) {
    return false;
  }
  const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  const storedKey = Buffer.from(keyHex, "hex");
  if (derived.length !== storedKey.length) {
    return false;
  }
  return timingSafeEqual(derived, storedKey);
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateTokenId(): string {
  return randomUUID();
}

export const DEFAULT_RESET_CODE_TTL_MINUTES = 15;

export function generateResetCode(): string {
  return String(randomInt(100_000, 1_000_000));
}

export function hashResetCode(userId: number, code: string): string {
  return hashToken(`reset:${userId}:${code.trim()}`);
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

function signSegment(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

function signJwt<T extends { iat: number; exp: number }>(
  payload: T,
  secret: string,
): string {
  const headerSegment = toBase64Url(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  );
  const payloadSegment = toBase64Url(JSON.stringify(payload));
  const signature = signSegment(`${headerSegment}.${payloadSegment}`, secret);
  return `${headerSegment}.${payloadSegment}.${signature}`;
}

function verifyJwt<T extends { exp: number }>(
  token: string,
  secret: string,
): T | null {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }
  const [headerSegment, payloadSegment, signatureSegment] = parts;
  if (!headerSegment || !payloadSegment || !signatureSegment) {
    return null;
  }
  const expected = signSegment(`${headerSegment}.${payloadSegment}`, secret);
  const actualBuf = Buffer.from(signatureSegment);
  const expectedBuf = Buffer.from(expected);
  if (
    actualBuf.length !== expectedBuf.length ||
    !timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(payloadSegment, "base64url").toString("utf8"),
    ) as T;
    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= now) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function signAccessToken(
  claims: Omit<AccessTokenPayload, "type" | "iat" | "exp">,
  secret: string,
  expiresInSeconds = DEFAULT_ACCESS_TTL_SECONDS,
): { token: string; expiresAt: number } {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInSeconds;
  const payload: AccessTokenPayload = {
    type: "access",
    ...claims,
    iat: now,
    exp,
  };
  return {
    token: signJwt(payload, secret),
    expiresAt: exp * 1000,
  };
}

export function signRefreshToken(
  claims: Omit<RefreshTokenPayload, "type" | "iat" | "exp">,
  secret: string,
  expiresInSeconds = DEFAULT_REFRESH_TTL_SECONDS,
): { token: string; expiresAt: number } {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInSeconds;
  const payload: RefreshTokenPayload = {
    type: "refresh",
    ...claims,
    iat: now,
    exp,
  };
  return {
    token: signJwt(payload, secret),
    expiresAt: exp * 1000,
  };
}

export function verifyAccessToken(
  token: string,
  secret: string,
): AccessTokenPayload | null {
  const payload = verifyJwt<AccessTokenPayload>(token, secret);
  if (payload?.type !== "access") {
    return null;
  }
  return payload;
}

export function verifyRefreshToken(
  token: string,
  secret: string,
): RefreshTokenPayload | null {
  const payload = verifyJwt<RefreshTokenPayload>(token, secret);
  if (payload?.type !== "refresh") {
    return null;
  }
  return payload;
}
