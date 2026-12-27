import { describe, expect, it } from "vitest";
import { isShadowingWav } from "./is-shadowing-wav.js";

function createWav({ format = 1, channels = 1, rate = 16_000, bits = 16 }) {
  const wav = Buffer.alloc(36);
  wav.write("RIFF", 0);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(format, 20);
  wav.writeUInt16LE(channels, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt16LE(bits, 34);
  return wav;
}

describe("isShadowingWav", () => {
  it("accepts 16 kHz mono 16-bit audio, also after another chunk", () => {
    const wav = createWav({});
    const junk = Buffer.alloc(12);
    junk.write("JUNK", 0);
    junk.writeUInt32LE(3, 4);
    expect(isShadowingWav(wav)).toBe(true);
    expect(
      isShadowingWav(
        Buffer.concat([wav.subarray(0, 12), junk, wav.subarray(12)]),
      ),
    ).toBe(true);
  });

  it.each([
    ["compressed audio", createWav({ format: 85 })],
    ["stereo", createWav({ channels: 2 })],
    ["another rate", createWav({ rate: 44_100 })],
    ["another depth", createWav({ bits: 8 })],
    ["a cut header", createWav({}).subarray(0, 30)],
    ["another file", Buffer.from("not a recording")],
    ["an empty file", Buffer.alloc(0)],
  ])("refuses %s", (_, file) => {
    expect(isShadowingWav(file)).toBe(false);
  });
});
