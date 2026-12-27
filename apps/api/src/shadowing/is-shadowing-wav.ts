import { SHADOWING_SAMPLE_RATE } from "@ie307/contracts";

const PCM = 1;

export function isShadowingWav(file: Buffer): boolean {
  if (
    file.toString("latin1", 0, 4) !== "RIFF" ||
    file.toString("latin1", 8, 12) !== "WAVE"
  ) {
    return false;
  }
  let offset = 12;
  while (offset + 8 <= file.length) {
    const size = file.readUInt32LE(offset + 4);
    const content = offset + 8;
    if (file.toString("latin1", offset, offset + 4) === "fmt ") {
      return (
        size >= 16 &&
        content + 16 <= file.length &&
        file.readUInt16LE(content) === PCM &&
        file.readUInt16LE(content + 2) === 1 &&
        file.readUInt32LE(content + 4) === SHADOWING_SAMPLE_RATE &&
        file.readUInt16LE(content + 14) === 16
      );
    }
    offset = content + size + (size % 2);
  }
  return false;
}
