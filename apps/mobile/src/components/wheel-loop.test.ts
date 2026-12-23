import { homeIndex, LOOP_COPIES, loopValue } from "./wheel-loop";

describe("looping wheel", () => {
  it("wraps rows past either end back to a value", () => {
    expect(loopValue(0, 60)).toBe(0);
    expect(loopValue(61, 60)).toBe(1);
    expect(loopValue(-1, 24)).toBe(23);
  });

  it("homes every value in the middle copy", () => {
    for (const count of [24, 60]) {
      for (let value = 0; value < count; value++) {
        const index = homeIndex(value, count);
        expect(loopValue(index, count)).toBe(value);
        expect(Math.floor(index / count)).toBe(Math.floor(LOOP_COPIES / 2));
      }
    }
  });

  it("leaves room to spin a long way before the end", () => {
    const rows = 60 * LOOP_COPIES;
    expect(homeIndex(0, 60)).toBeGreaterThan(1000);
    expect(rows - homeIndex(59, 60)).toBeGreaterThan(1000);
  });
});
