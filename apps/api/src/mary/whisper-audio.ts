import { detectAudioType } from "../social/voice-audio.js";

type WhisperAudio = { mimeType: string; durationMs: number | null };

function readWavDuration(audio: Buffer): number | null {
  let byteRate = 0;
  let position = 12;
  while (position + 8 <= audio.length) {
    const chunk = audio.toString("ascii", position, position + 4);
    const size = audio.readUInt32LE(position + 4);
    if (chunk === "fmt " && position + 20 <= audio.length) {
      byteRate = audio.readUInt32LE(position + 16);
    }
    if (chunk === "data") {
      const length = Math.min(size, audio.length - position - 8);
      return byteRate > 0 ? Math.round((length / byteRate) * 1_000) : null;
    }
    position += 8 + size + (size % 2);
  }
  return null;
}

export function readWhisperAudio(audio: Buffer): WhisperAudio | null {
  if (
    audio.length > 12 &&
    audio.toString("ascii", 0, 4) === "RIFF" &&
    audio.toString("ascii", 8, 12) === "WAVE"
  ) {
    const durationMs = readWavDuration(audio);
    return durationMs ? { mimeType: "audio/wav", durationMs } : null;
  }
  const mimeType = detectAudioType(audio);
  return mimeType ? { mimeType, durationMs: null } : null;
}
