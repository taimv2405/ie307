import { getDayKey } from "@ie307/contracts";
import { describe, expect, it } from "vitest";
import { getWeekStart } from "./climb-calendar.js";
import { getPointsUpTo, hasPassed } from "./climb-order.js";

const fuji = (points: number) => ({ floor: "fuji" as const, points });

describe("hasPassed", () => {
  it("needs someone in between", () => {
    expect(hasPassed(fuji(20), fuji(30), fuji(25))).toBe(true);
    expect(hasPassed(fuji(20), fuji(30), fuji(20))).toBe(true);
    expect(hasPassed(fuji(20), fuji(30), fuji(30))).toBe(false);
    expect(hasPassed(fuji(20), fuji(30), fuji(10))).toBe(false);
  });

  it("counts the way through a gate, but not points over the top", () => {
    const clouds = { floor: "clouds" as const, points: 0 };
    expect(hasPassed(fuji(130), clouds, fuji(150))).toBe(true);
    expect(hasPassed(fuji(125), fuji(140), fuji(130))).toBe(false);
  });

  it("keeps the sky and the sea apart", () => {
    const before = { floor: "clouds" as const, points: 0 };
    const after = { floor: "clouds" as const, points: 200 };
    const other = { floor: "reef" as const, points: 100 };
    expect(hasPassed(before, after, other)).toBe(false);
  });
});

it("adds up the floors below", () => {
  expect(getPointsUpTo({ floor: "river", points: 30 })).toBe(120 + 240 + 30);
});

it("starts the week on Monday in Vietnam", () => {
  // Sunday evening and Monday just after midnight, both in Vietnam.
  const sunday = new Date("2026-12-27T16:59:00Z");
  const monday = new Date("2026-12-27T17:01:00Z");
  expect(getWeekStart(sunday).toISOString()).toBe("2026-12-20T17:00:00.000Z");
  expect(getWeekStart(monday).toISOString()).toBe("2026-12-27T17:00:00.000Z");
  expect(getDayKey(monday)).toBe("2026-12-28");
});
