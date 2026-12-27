import { listenForEnd, measureDb } from "./listen-for-end";

function moments(...parts: [db: number, ms: number][]) {
  return parts.flatMap(([db, ms]) =>
    Array.from({ length: ms / 100 }, () => ({ db, durationMs: 100 })),
  );
}

describe("listenForEnd", () => {
  test("waits for the learner to begin, but not forever", () => {
    expect(listenForEnd(moments([-60, 3000]))).toBe("listening");
    expect(listenForEnd(moments([-60, 6000]))).toBe("nothing");
  });

  test("goes on through the short pauses inside a sentence", () => {
    expect(
      listenForEnd(moments([-60, 1000], [-20, 800], [-55, 700], [-22, 500])),
    ).toBe("listening");
  });

  test("ends after a long pause", () => {
    expect(listenForEnd(moments([-20, 1500], [-55, 1300]))).toBe("finished");
  });

  test("also ends in a noisy room", () => {
    expect(listenForEnd(moments([-35, 500], [-12, 1500], [-35, 1300]))).toBe(
      "finished",
    );
  });
});

test("measures how loud a sound is", () => {
  expect(measureDb(new Int16Array(100).fill(16384))).toBeCloseTo(-6.02, 1);
  expect(measureDb(new Int16Array(100))).toBe(-Infinity);
});
