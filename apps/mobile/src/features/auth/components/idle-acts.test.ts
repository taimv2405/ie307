import { ACT_MS, ACTS, AT_REST, follow, type Track } from "./idle-acts";

/** Every 20 ms of a while. */
function* moments(from: number, to: number) {
  for (let ms = from; ms <= to; ms += 20) yield ms;
}

test("goes from one key to the next, and stays at both ends", () => {
  const track = [
    [100, 0],
    [200, 10],
    [400, -10],
  ] as const;
  expect([0, 100, 150, 200, 300, 400, 999].map((ms) => follow(track, ms))) //
    .toEqual([0, 0, 5, 10, 0, -10, -10]);
});

describe.each(["grooming", "reading"] as const)("%s", (act) => {
  const { head, shut, worn, far, near, book, glasses } = ACTS[act];

  test.each([0, ACT_MS[act]])("sits there as usual at %i ms", (ms) => {
    const tracks = [head, shut, worn, far.gone, near.gone];
    expect(tracks.map((track) => follow(track, ms))).toEqual([0, 0, 0, 0, 0]);
    const parts = { far, near, book, glasses };
    for (const [name, { x, y, turn }] of Object.entries(parts)) {
      expect([name, follow(x, ms), follow(y, ms), follow(turn, ms)]).toEqual([
        name,
        AT_REST[name as keyof typeof parts].x,
        AT_REST[name as keyof typeof parts].y,
        0,
      ]);
    }
  });

  test("shows its arms only once the paws on the edge are gone", () => {
    for (const ms of moments(0, ACT_MS[act])) {
      for (const { y, gone } of [far, near]) {
        // Above this the edge of the card does not hide the paw any more.
        if (follow(y, ms) < 60) expect(follow(gone, ms)).toBe(1);
      }
    }
  });

  test("never lifts an arm so high that we see where it ends", () => {
    const ends = [
      { arm: far, x: -60, y: 234 },
      { arm: near, x: 102, y: 232 },
    ];
    for (const ms of moments(0, ACT_MS[act])) {
      for (const { arm, x, y } of ends) {
        const turn = (follow(arm.turn, ms) * Math.PI) / 180;
        const end = x * Math.sin(turn) + y * Math.cos(turn);
        // It is 70 wide, so one corner may be a little higher.
        expect(follow(arm.y, ms) + end).toBeGreaterThan(15);
      }
    }
  });
});

describe("reading", () => {
  const { far, near, book, glasses, worn } = ACTS.reading;

  const start = (track: Track) => track[0][0];
  const end = (track: Track) => track[track.length - 1][0];
  const [putOn, takenOff] = [start(worn), end(worn)];

  test("takes five seconds", () => {
    expect(takenOff - putOn).toBeGreaterThanOrEqual(5000);
    expect(takenOff - putOn).toBeLessThan(5200);
  });

  test("the book stays in one paw", () => {
    for (const ms of moments(start(book.y), end(book.y))) {
      expect(follow(far.x, ms) - follow(book.x, ms)).toBeCloseTo(-56);
      expect(follow(far.y, ms) - follow(book.y, ms)).toBeCloseTo(85);
    }
  });

  test("the glasses stay in the other one until they are on its nose", () => {
    const carried = [
      ...moments(start(glasses.y), putOn),
      ...moments(takenOff, end(glasses.y)),
    ];
    for (const ms of carried) {
      expect(follow(near.x, ms) - follow(glasses.x, ms)).toBeCloseTo(81);
      expect(follow(near.y, ms) - follow(glasses.y, ms)).toBeCloseTo(9);
    }
  });
});
