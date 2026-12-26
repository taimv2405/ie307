import { act, render, screen } from "@testing-library/react-native";

import i18n from "@/lib/i18n";

import { formatClock, SearchClock } from "./search-clock";

// The real one needs its native side.
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: () => true,
}));

const getTime = () => screen.getByTestId("match-clock").props["aria-label"];
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

beforeEach(async () => {
  jest.useFakeTimers();
  await i18n.changeLanguage("en");
});

afterEach(() => {
  jest.useRealTimers();
});

it("writes minutes and seconds", () => {
  expect([0, 9, 60, 754, 3_600].map(formatClock)).toEqual([
    "0:00",
    "0:09",
    "1:00",
    "12:34",
    "60:00",
  ]);
});

it("runs from when the search began, and does not jump with a new answer", async () => {
  const startedAt = Date.now() - 57_000;
  const { rerender } = await render(<SearchClock startedAt={startedAt} />);
  expect(getTime()).toBe("Searching for 0:57");
  await pass(3_000);
  expect(getTime()).toBe("Searching for 1:00");

  await rerender(<SearchClock startedAt={Date.now()} />);
  await pass(1_000);
  expect(getTime()).toBe("Searching for 1:01");
});
