import { joinClips, readPcm, toWav } from "./wav";

const BYTES_PER_MS = 32;

function sound(ms: number, value: number) {
  return new Uint8Array(ms * BYTES_PER_MS).fill(value);
}

describe("wav", () => {
  test("reads back the sound it wrote", () => {
    const wav = toWav([sound(10, 1), sound(5, 2)]);

    expect(readPcm(wav)).toEqual(
      new Uint8Array([...sound(10, 1), ...sound(5, 2)]),
    );
  });

  test("skips what comes before the sound", () => {
    const wav = toWav([sound(4, 7)]);
    const extra = new Uint8Array([76, 73, 83, 84, 3, 0, 0, 0, 1, 2, 3, 0]);
    const withExtra = new Uint8Array([
      ...wav.subarray(0, 36),
      ...extra,
      ...wav.subarray(36),
    ]);

    expect(readPcm(withExtra)).toEqual(sound(4, 7));
  });

  test("plays the word of one voice, a silence, then the other voice", () => {
    const clip = { fromMs: 1000, toMs: 1200 };
    const pcm = readPcm(
      joinClips([
        { pcm: sound(3000, 1), ...clip },
        { pcm: sound(3000, 2), ...clip },
      ]),
    );
    const valueAt = (ms: number) => pcm[ms * BYTES_PER_MS];

    expect(pcm.length / BYTES_PER_MS).toBe(320 + 350 + 320);
    expect([valueAt(0), valueAt(400), valueAt(700)]).toEqual([1, 0, 2]);
  });

  test("stays inside the recording at both ends", () => {
    const pcm = readPcm(
      joinClips([{ pcm: sound(300, 1), fromMs: 0, toMs: 300 }]),
    );

    expect(pcm).toEqual(sound(300, 1));
  });
});
