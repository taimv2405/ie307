const VOICE_DB = -42;
const PAUSE_DROP_DB = 16;
const PAUSE_MS = 1300;
const NOTHING_SAID_MS = 6000;

export type SpeechMoment = { db: number; durationMs: number };

export function measureDb(samples: Int16Array): number {
  if (samples.length === 0) return -Infinity;
  let sum = 0;
  for (const sample of samples) sum += (sample / 32768) ** 2;
  return 10 * Math.log10(sum / samples.length);
}

export function listenForEnd(
  moments: SpeechMoment[],
): "listening" | "finished" | "nothing" {
  const loudest = Math.max(...moments.map(({ db }) => db));
  if (loudest < VOICE_DB) {
    const waitedMs = moments.reduce(
      (sum, { durationMs }) => sum + durationMs,
      0,
    );
    return waitedMs >= NOTHING_SAID_MS ? "nothing" : "listening";
  }

  const quietBelow = Math.max(loudest - PAUSE_DROP_DB, VOICE_DB);
  let pauseMs = 0;
  for (const { db, durationMs } of moments.toReversed()) {
    if (db >= quietBelow) break;
    pauseMs += durationMs;
  }
  return pauseMs >= PAUSE_MS ? "finished" : "listening";
}
