const samples: Record<string, number> = {
  "say-that-again": require("@/assets/audio/speaking/say-that-again.m4a"),
  "get-to-the-station": require("@/assets/audio/speaking/get-to-the-station.m4a"),
  "glass-of-water": require("@/assets/audio/speaking/glass-of-water.m4a"),
  "store-close": require("@/assets/audio/speaking/store-close.m4a"),
  "something-to-read": require("@/assets/audio/speaking/something-to-read.m4a"),
};

export function sampleAudio(id: string): number | undefined {
  return Object.hasOwn(samples, id) ? samples[id] : undefined;
}
