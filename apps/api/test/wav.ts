const RATE = 16_000;

export function toWav(parts: [ms: number, volume: number][]): Buffer {
  const samples = parts.flatMap(([ms, volume]) =>
    Array.from({ length: Math.round((RATE * ms) / 1_000) }, (_, index) =>
      Math.round(Math.sin((index / RATE) * 2 * Math.PI * 220) * volume),
    ),
  );
  const audio = Buffer.alloc(44 + samples.length * 2);
  audio.write("RIFF", 0, "ascii");
  audio.writeUInt32LE(audio.length - 8, 4);
  audio.write("WAVEfmt ", 8, "ascii");
  audio.writeUInt32LE(16, 16);
  audio.writeUInt16LE(1, 20);
  audio.writeUInt16LE(1, 22);
  audio.writeUInt32LE(RATE, 24);
  audio.writeUInt32LE(RATE * 2, 28);
  audio.writeUInt16LE(2, 32);
  audio.writeUInt16LE(16, 34);
  audio.write("data", 36, "ascii");
  audio.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, index) => {
    audio.writeInt16LE(sample, 44 + index * 2);
  });
  return audio;
}
