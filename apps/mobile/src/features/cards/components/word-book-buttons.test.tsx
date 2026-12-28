import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import i18n from "@/lib/i18n";
import { useTodayCards } from "@/lib/learning";
import type { LearningCard } from "@/lib/learning/types";
import { useTodaySync } from "@/lib/today";

import { WordBookButtons } from "./word-book-buttons";

jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("@/lib/learning", () => ({ useTodayCards: jest.fn() }));
jest.mock("@/lib/today", () => ({ useTodaySync: jest.fn() }));

beforeEach(() => i18n.changeLanguage("en"));

it("opens the word book, and the review when words are left", async () => {
  jest.mocked(useTodayCards).mockReturnValue([{}, {}] as LearningCard[]);
  await render(<WordBookButtons />);

  await fireEvent.press(screen.getByTestId("study-word-book"));
  expect(router.push).toHaveBeenLastCalledWith("/cards");
  await fireEvent.press(screen.getByTestId("study-review"));
  expect(router.push).toHaveBeenLastCalledWith("/review");
  expect(useTodaySync).toHaveBeenCalled();
});

it("leaves out the review when nothing is left for today", async () => {
  jest.mocked(useTodayCards).mockReturnValue([]);
  await render(<WordBookButtons />);
  expect(screen.getByTestId("study-word-book")).toBeOnTheScreen();
  expect(screen.queryByTestId("study-review")).toBeNull();
});
