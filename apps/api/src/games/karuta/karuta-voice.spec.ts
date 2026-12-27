import { beforeAll, describe, expect, it } from "vitest";
import { toWav } from "../../../test/wav.js";
import { NounDictionary, type NounSource } from "../noun-dictionary.js";
import { KarutaLibrary, type KarutaRow } from "./karuta-library.js";
import { judgeHeard, trimTake } from "./karuta-voice.js";

let rows: KarutaRow[];
let dictionary: NounSource;

beforeAll(async () => {
  rows = await new KarutaLibrary().load();
  dictionary = await new NounDictionary().load();
});

const judge = (id: string, ...heard: string[]) =>
  judgeHeard(
    heard,
    rows.find((row) => row.id === id)!,
    (text) => dictionary.find(text),
  );

describe("what was heard", () => {
  it("fits when noun and particle are right, however they are written", () => {
    expect(judge("denwa-o-kakeru", "電話を")).toBe("fits");
    expect(judge("denwa-o-kakeru", "でんわお。")).toBe("fits");
    expect(judge("doa-ga-aku", "どあ が")).toBe("fits");
    expect(judge("hashi-de-taberu", "橋で")).toBe("fits");
    expect(judge("denwa-o-kakeru", "天を", "電話を")).toBe("fits");
    for (const row of rows) {
      expect(judge(row.id, row.noun + row.particle), row.id).toBe("fits");
      expect(judge(row.id, row.nounReading + row.particle), row.id).toBe(
        "fits",
      );
    }
  });

  it("does not fit with another particle, even as a second guess", () => {
    expect(judge("denwa-o-kakeru", "電話が", "電話を")).toBe("wrongParticle");
    expect(judge("denwa-o-kakeru", "電話")).toBe("wrongParticle");
  });

  it("does not fit with another word", () => {
    expect(judge("denwa-o-kakeru", "ドアを")).toBe("wrongWord");
    expect(judge("denwa-o-kakeru", "を")).toBe("wrongWord");
  });
});

describe("a recording", () => {
  const READING = "でんわを";

  it("loses the silence around the voice and gets louder", () => {
    const take = trimTake(
      toWav([
        [900, 20],
        [600, 2_000],
        [1_100, 20],
      ]),
      READING,
    );
    if (take?.verdict !== "fits") throw new Error("Expected a recording");
    expect(take.speechMs).toBeGreaterThanOrEqual(600);
    expect(take.speechMs).toBeLessThanOrEqual(720);
    const durationMs = (take.audio.length - 44) / 32;
    expect(durationMs).toBeLessThan(900);
    const loudest = Math.max(
      ...Array.from({ length: 4_000 }, (_, index) =>
        Math.abs(take.audio.readInt16LE(44 + index * 2)),
      ),
    );
    expect(loudest).toBeGreaterThan(15_000);
  });

  it("is refused when it is drawn out, silent or not a WAV", () => {
    expect(trimTake(toWav([[3_500, 5_000]]), READING)).toEqual({
      verdict: "tooSlow",
    });
    expect(trimTake(toWav([[1_500, 40]]), READING)).toEqual({
      verdict: "tooQuiet",
    });
    expect(trimTake(Buffer.from("not a recording at all"), READING)).toBeNull();
    expect(trimTake(toWav([[600, 4_000]]).subarray(0, 30), READING)).toBeNull();
  });
});
