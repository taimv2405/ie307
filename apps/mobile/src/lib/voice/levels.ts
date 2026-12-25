import { VOICE_LEVELS } from "@ie307/contracts";

/** Quieter than this is background noise. */
const QUIET_DB = -52;
const LOUD_DB = -8;

/** Turns what the microphone measures, in dBFS, into 0 to 100. */
export function toLevel(decibels: number): number {
  const share = (decibels - QUIET_DB) / (LOUD_DB - QUIET_DB);
  return Math.round(Math.min(1, Math.max(0, share)) * 100);
}

/** Fits any number of measurements into the bars, keeping the loud parts. */
export function toBars(levels: number[], count = VOICE_LEVELS): number[] {
  if (levels.length <= count) return levels;
  return Array.from({ length: count }, (_, bar) =>
    Math.max(
      ...levels.slice(
        Math.floor((bar * levels.length) / count),
        Math.floor(((bar + 1) * levels.length) / count),
      ),
    ),
  );
}

export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
