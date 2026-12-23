const samples: Record<string, number> = {
  "say-that-again": require("@/assets/audio/speaking/say-that-again.wav"),
  "get-to-the-station": require("@/assets/audio/speaking/get-to-the-station.wav"),
  "glass-of-water": require("@/assets/audio/speaking/glass-of-water.wav"),
  "store-close": require("@/assets/audio/speaking/store-close.wav"),
  "something-to-read": require("@/assets/audio/speaking/something-to-read.wav"),
};

export function sampleAudio(id: string): number | undefined {
  return Object.hasOwn(samples, id) ? samples[id] : undefined;
}
