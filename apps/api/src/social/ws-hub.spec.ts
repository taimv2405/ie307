import { EventEmitter } from "node:events";
import type { Server } from "node:http";
import type { ConfigService } from "@nestjs/config";
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it, vi } from "vitest";
import { signAccessToken } from "../modules/auth/utils/auth.crypto.js";
import {
  decodeWsFrames,
  encodeWsTextFrame,
  SocialRealtimeHub,
} from "./ws-hub.js";

function encodeClientMaskedTextFrame(text: string): Buffer {
  const payload = Buffer.from(text, "utf8");
  const mask = Buffer.from([0x12, 0x34, 0x56, 0x78]);
  const masked = Buffer.alloc(payload.length);
  for (let i = 0; i < payload.length; i += 1) {
    masked[i] = payload[i] ^ mask[i & 3];
  }

  let header: Buffer;
  if (payload.length < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = 0x80 | payload.length;
  } else {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(payload.length, 2);
  }
  return Buffer.concat([header, mask, masked]);
}

describe("RFC 6455 WebSocket framing", () => {
  it("encodes and decodes short and medium UTF-8 Japanese messages", () => {
    const shortText = JSON.stringify({ type: "message", text: "こんにちは！" });
    const mediumText = JSON.stringify({
      type: "message",
      text: "日本語を勉強しましょう。".repeat(20),
    });

    const combined = Buffer.concat([
      encodeWsTextFrame(shortText),
      encodeClientMaskedTextFrame(mediumText),
    ]);

    const { frames, remainder } = decodeWsFrames(combined);
    expect(remainder.length).toBe(0);
    expect(frames).toHaveLength(2);
    expect(frames[0].payload.toString("utf8")).toBe(shortText);
    expect(frames[1].payload.toString("utf8")).toBe(mediumText);
  });

  it("buffers partial frames across chunk boundaries", () => {
    const full = encodeClientMaskedTextFrame(
      '{"type":"typing","isTyping":true}',
    );
    const part1 = full.subarray(0, 8);
    const part2 = full.subarray(8);

    const first = decodeWsFrames(part1);
    expect(first.frames).toHaveLength(0);
    expect(first.remainder.length).toBe(8);

    const second = decodeWsFrames(Buffer.concat([first.remainder, part2]));
    expect(second.frames).toHaveLength(1);
    expect(second.frames[0].payload.toString("utf8")).toBe(
      '{"type":"typing","isTyping":true}',
    );
  });
});

describe("who is looking at the app", () => {
  const SECRET = "test-secret";
  const ALICE = 7;

  afterEach(() => vi.useRealTimers());

  function connect() {
    const server = new EventEmitter();
    const hub = new SocialRealtimeHub({
      get: () => SECRET,
    } as unknown as ConfigService);
    hub.attach(server as unknown as Server);

    const { token } = signAccessToken(
      {
        sub: ALICE,
        email: "alice@example.com",
        name: "Alice",
        provider: "email",
        role: "learner",
      },
      SECRET,
    );
    const socket = new PassThrough();
    // Swallows what the hub writes, so it does not come back as input.
    socket.write = () => true;
    const request = {
      url: `/ws/social?token=${encodeURIComponent(token)}`,
      headers: { "sec-websocket-key": "key" },
    };
    server.emit("upgrade", request, socket, Buffer.alloc(0));
    const send = (message: object) =>
      socket.emit("data", encodeClientMaskedTextFrame(JSON.stringify(message)));
    return { hub, socket, send };
  }

  it("knows when the app goes to the background and comes back", () => {
    const { hub, send } = connect();
    expect(hub.isUserLooking(ALICE)).toBe(true);
    send({ type: "visibility", isVisible: false });
    expect(hub.isUserLooking(ALICE)).toBe(false);
    expect(hub.isUserOnline(ALICE)).toBe(true);
    send({ type: "visibility", isVisible: true });
    expect(hub.isUserLooking(ALICE)).toBe(true);
    expect(hub.isUserLooking(ALICE + 1)).toBe(false);
    hub.onModuleDestroy();
  });

  it("drops a connection that stopped answering", () => {
    vi.useFakeTimers();
    const { hub, send } = connect();
    vi.advanceTimersByTime(25_000);
    send({ type: "visibility", isVisible: true });
    vi.advanceTimersByTime(25_000);
    expect(hub.isUserOnline(ALICE)).toBe(true);
    vi.advanceTimersByTime(25_000);
    expect(hub.isUserOnline(ALICE)).toBe(false);
    hub.onModuleDestroy();
  });
});
