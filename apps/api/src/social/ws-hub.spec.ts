import { describe, expect, it } from "vitest";
import { decodeWsFrames, encodeWsTextFrame } from "./ws-hub.js";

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
