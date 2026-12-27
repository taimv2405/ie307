import {
  getSpeechMs,
  type KarutaVerdict,
  MAX_KARUTA_TAKE_MS,
  toHiragana,
} from "@ie307/contracts";
import type { NounSource } from "../noun-dictionary.js";
import type { KarutaRow } from "./karuta-library.js";

const NOISE = /[\s。、．，.,!?！？「」…]/g;
const PARTICLES = [
  "から",
  "まで",
  "より",
  "を",
  "お",
  "に",
  "が",
  "は",
  "わ",
  "で",
  "と",
  "へ",
  "え",
  "も",
  "の",
];
const SAME_SOUND: Record<string, string> = { お: "を", え: "へ", わ: "は" };

const toSound = (particle: string) => SAME_SOUND[particle] ?? particle;

function isSameNoun(
  heard: string,
  { noun, nounReading }: KarutaRow,
  find: NounSource["find"],
) {
  if (!heard) return false;
  const reading = toHiragana(nounReading);
  return (
    heard === noun ||
    toHiragana(heard) === reading ||
    find(heard).some((found) => toHiragana(found.reading) === reading)
  );
}

export function judgeHeard(
  heard: readonly string[],
  row: KarutaRow,
  find: NounSource["find"],
): KarutaVerdict {
  let hasNoun = false;
  for (const candidate of heard) {
    const clean = candidate.replace(NOISE, "");
    for (const particle of PARTICLES) {
      if (!clean.endsWith(particle)) continue;
      if (!isSameNoun(clean.slice(0, -particle.length), row, find)) continue;
      return toSound(particle) === toSound(row.particle)
        ? "fits"
        : "wrongParticle";
    }
    hasNoun ||= isSameNoun(clean, row, find);
  }
  return hasNoun ? "wrongParticle" : "wrongWord";
}

const HEADER_BYTES = 44;
const FRAME_MS = 20;
const LOUD_SHARE = 0.12;
const HUM_GAIN = 2.2;
const LOUDEST_HUM_SHARE = 0.35;
const QUIETEST_PEAK = 500;
const WANTED_PEAK = 26_000;
const LOUDEST_GAIN = 12;
const BEFORE_MS = 60;
const AFTER_MS = 140;
const MIN_SPEECH_MS = 200;
const SLOWEST_SHARE = 1.9;
const SLOWEST_EXTRA_MS = 500;

type Pcm = { rate: number; samples: Int16Array };

function readPcm(audio: Buffer): Pcm | null {
  if (
    audio.length < HEADER_BYTES ||
    audio.toString("ascii", 0, 4) !== "RIFF" ||
    audio.toString("ascii", 8, 12) !== "WAVE"
  ) {
    return null;
  }
  let rate = 0;
  let position = 12;
  while (position + 8 <= audio.length) {
    const chunk = audio.toString("ascii", position, position + 4);
    const size = audio.readUInt32LE(position + 4);
    const start = position + 8;
    if (chunk === "fmt " && start + 16 <= audio.length) {
      const isPcm = audio.readUInt16LE(start) === 1;
      const channels = audio.readUInt16LE(start + 2);
      const bits = audio.readUInt16LE(start + 14);
      if (!isPcm || channels !== 1 || bits !== 16) return null;
      rate = audio.readUInt32LE(start + 4);
    }
    if (chunk === "data") {
      if (rate < 8_000 || rate > 48_000) return null;
      const length = Math.floor(Math.min(size, audio.length - start) / 2);
      const samples = new Int16Array(length);
      for (let index = 0; index < length; index += 1) {
        samples[index] = audio.readInt16LE(start + index * 2);
      }
      return { rate, samples };
    }
    position = start + size + (size % 2);
  }
  return null;
}

function writePcm({ rate, samples }: Pcm): Buffer {
  const audio = Buffer.alloc(HEADER_BYTES + samples.length * 2);
  audio.write("RIFF", 0, "ascii");
  audio.writeUInt32LE(audio.length - 8, 4);
  audio.write("WAVEfmt ", 8, "ascii");
  audio.writeUInt32LE(16, 16);
  audio.writeUInt16LE(1, 20);
  audio.writeUInt16LE(1, 22);
  audio.writeUInt32LE(rate, 24);
  audio.writeUInt32LE(rate * 2, 28);
  audio.writeUInt16LE(2, 32);
  audio.writeUInt16LE(16, 34);
  audio.write("data", 36, "ascii");
  audio.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, index) => {
    audio.writeInt16LE(sample, HEADER_BYTES + index * 2);
  });
  return audio;
}

export type TrimmedTake =
  | { verdict: "fits"; audio: Buffer; speechMs: number }
  | { verdict: "tooSlow" | "tooQuiet" }
  | null;

export function trimTake(audio: Buffer, reading: string): TrimmedTake {
  const pcm = readPcm(audio);
  if (!pcm) return null;
  const { rate, samples } = pcm;
  if ((samples.length / rate) * 1_000 > MAX_KARUTA_TAKE_MS + 1_000) return null;

  const frame = Math.round((rate * FRAME_MS) / 1_000);
  const levels: number[] = [];
  let peak = 0;
  for (let start = 0; start + frame <= samples.length; start += frame) {
    let sum = 0;
    for (let index = start; index < start + frame; index += 1) {
      sum += samples[index] ** 2;
      peak = Math.max(peak, Math.abs(samples[index]));
    }
    levels.push(Math.sqrt(sum / frame));
  }
  if (peak < QUIETEST_PEAK) return { verdict: "tooQuiet" };

  const sorted = levels.toSorted((a, b) => b - a);
  const voice = sorted[Math.floor(sorted.length * 0.05)];
  const hum = sorted[Math.floor(sorted.length * 0.9)];
  const loud = Math.max(
    voice * LOUD_SHARE,
    Math.min(hum * HUM_GAIN, voice * LOUDEST_HUM_SHARE),
  );
  const isLoud = (level: number, index: number) =>
    level >= loud && (levels[index + 1] >= loud || levels[index - 1] >= loud);
  const first = levels.findIndex(isLoud);
  const last = levels.findLastIndex(isLoud);
  const speechMs = (last - first + 1) * FRAME_MS;
  if (first === -1 || speechMs < MIN_SPEECH_MS) return { verdict: "tooQuiet" };
  if (speechMs > getSpeechMs(reading) * SLOWEST_SHARE + SLOWEST_EXTRA_MS) {
    return { verdict: "tooSlow" };
  }

  const toSamples = (ms: number) => Math.round((rate * ms) / 1_000);
  const from = Math.max(0, first * frame - toSamples(BEFORE_MS));
  const to = (last + 1) * frame + toSamples(AFTER_MS);
  const gain = Math.min(LOUDEST_GAIN, Math.max(1, WANTED_PEAK / peak));
  const louder = samples
    .slice(from, to)
    .map((sample) =>
      Math.round(Math.max(-32_768, Math.min(32_767, sample * gain))),
    );
  return {
    verdict: "fits",
    audio: writePcm({ rate, samples: louder }),
    speechMs: speechMs + BEFORE_MS,
  };
}
