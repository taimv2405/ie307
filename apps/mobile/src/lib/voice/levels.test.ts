import { VOICE_LEVELS } from "@ie307/contracts";

import { formatDuration, toBars, toLevel } from "./levels";

it("turns decibels into a level between silence and shouting", () => {
  expect(toLevel(-160)).toBe(0);
  expect(toLevel(-30)).toBe(50);
  expect(toLevel(0)).toBe(100);
});

it("keeps short recordings as they are and squeezes long ones", () => {
  expect(toBars([10, 20, 30])).toEqual([10, 20, 30]);
  const long = Array.from({ length: 601 }, () => 5);
  long[300] = 90;
  const bars = toBars(long);
  expect(bars).toHaveLength(VOICE_LEVELS);
  expect(bars.filter((level) => level === 90)).toHaveLength(1);
  expect(Math.min(...bars)).toBe(5);
});

it("writes durations like a clock", () => {
  expect(formatDuration(900)).toBe("0:00");
  expect(formatDuration(7_400)).toBe("0:07");
  expect(formatDuration(60_000)).toBe("1:00");
});
