import { SHADOWING_SAMPLE_RATE } from "@ie307/contracts";

const HEADER_BYTES = 44;
const BYTES_PER_SAMPLE = 2;
const GAP_MS = 350;
const MARGIN_MS = 60;

export type Clip = { pcm: Uint8Array; fromMs: number; toMs: number };

function toOffset(ms: number) {
  return Math.round((ms / 1000) * SHADOWING_SAMPLE_RATE) * BYTES_PER_SAMPLE;
}

function join(chunks: Uint8Array[]): Uint8Array {
  const joined = new Uint8Array(
    chunks.reduce((total, { length }) => total + length, 0),
  );
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.length;
  }
  return joined;
}

export function toWav(chunks: Uint8Array[]): Uint8Array {
  const pcm = join(chunks);
  const header = new Uint8Array(HEADER_BYTES);
  const view = new DataView(header.buffer);
  const write = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      header[offset + index] = text.charCodeAt(index);
    }
  };
  write(0, "RIFF");
  view.setUint32(4, HEADER_BYTES - 8 + pcm.length, true);
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SHADOWING_SAMPLE_RATE, true);
  view.setUint32(28, SHADOWING_SAMPLE_RATE * BYTES_PER_SAMPLE, true);
  view.setUint16(32, BYTES_PER_SAMPLE, true);
  view.setUint16(34, BYTES_PER_SAMPLE * 8, true);
  write(36, "data");
  view.setUint32(40, pcm.length, true);
  return join([header, pcm]);
}

export function readPcm(wav: Uint8Array): Uint8Array {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  let offset = 12;
  while (offset + 8 <= wav.length) {
    const id = String.fromCharCode(...wav.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4, true);
    if (id === "data") return wav.subarray(offset + 8, offset + 8 + size);
    offset += 8 + size + (size % 2);
  }
  throw new Error("The file has no sound");
}

export function joinClips(clips: Clip[]): Uint8Array {
  const gap = new Uint8Array(toOffset(GAP_MS));
  return toWav(
    clips.flatMap(({ pcm, fromMs, toMs }, index) => {
      const part = pcm.subarray(
        toOffset(Math.max(0, fromMs - MARGIN_MS)),
        toOffset(toMs + MARGIN_MS),
      );
      return index === 0 ? [part] : [gap, part];
    }),
  );
}
