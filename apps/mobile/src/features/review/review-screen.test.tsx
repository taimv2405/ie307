import type { ActivityPhrase } from "@ie307/contracts";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import type { ReactNode } from "react";
import { Text as MockText } from "react-native";

import { useAuthStore } from "@/lib/auth";
import "@/lib/i18n";
import type { LearningCard } from "@/lib/learning/types";
import { EMPTY_TODAY } from "@/lib/today/apply-action";
import { getTodayKey } from "@/lib/today/dates";
import {
  getAccountKey,
  usePhraseStore,
  useTodayStore,
} from "@/lib/today/today-store";

import { ReviewScreen } from "./review-screen";
import type { ReviewSession } from "./review-session";

jest.mock("expo-router", () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
jest.mock("./components/review-card", () => ({
  ReviewCard: ({ card }: { card: LearningCard }) => (
    <MockText>{card.id}</MockText>
  ),
}));
jest.mock("./shadowing/use-sample", () => ({ usePreloadSample: jest.fn() }));
jest.mock("./components/review-top-bar", () => ({
  ReviewTopBar: ({ done, total }: { done: number; total: number }) => (
    <MockText>{`${done}/${total}`}</MockText>
  ),
}));
jest.mock("./components/review-summary", () => ({
  ReviewSummary: ({ session }: { session: ReviewSession }) => (
    <MockText>{`finished ${session.total}`}</MockText>
  ),
}));
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => jest.fn(),
}));
jest.mock("@/components/today-gate", () => ({
  TodayGate: ({ children }: { children: ReactNode }) => children,
}));
jest.mock("@tanstack/react-query", () => ({
  ...jest.requireActual("@tanstack/react-query"),
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));

const KEY = getAccountKey("1", "ja");
const params = jest.mocked(useLocalSearchParams);

function phrase(id: string): ActivityPhrase {
  return {
    id,
    activityId: "coffee",
    text: id,
    pronunciation: null,
    meaning: "nghĩa",
    usage: "cách dùng",
    grammarPattern: "mẫu câu",
    example: {
      text: `Sentence ${id}`,
      translation: "x",
      spans: [{ start: 0, end: 8 }],
    },
  };
}

function reviewOnWidget(phraseId: string) {
  return act(async () =>
    useTodayStore.getState().actions.enqueue(KEY, {
      type: "review",
      phraseId,
      rating: "good",
      date: getTodayKey(),
    }),
  );
}

beforeEach(() => {
  params.mockReturnValue({});
  useAuthStore.setState({
    user: {
      id: "1",
      email: "a@example.com",
      name: "A",
      role: "learner",
      provider: "email",
      avatarUrl: null,
      bio: null,
      jlptLevel: "N5",
      city: null,
      look: null,
      interests: [],
      hideCity: false,
      hideOnline: false,
      hasPassword: true,
      needsSetup: false,
    },
  });
  usePhraseStore.setState({
    accounts: { [KEY]: ["a", "b", "c"].map(phrase) },
  });
  useTodayStore.setState({
    accounts: {
      [KEY]: {
        state: {
          ...EMPTY_TODAY,
          // Newest first, so "a" was saved first.
          cards: ["c", "b", "a"].map((phraseId) => ({
            phraseId,
            status: "new",
            dueOn: getTodayKey(),
          })),
        },
        pending: [],
      },
    },
  });
});

it("leaves out cards reviewed on the widget while it was open", async () => {
  await render(<ReviewScreen />);
  expect(screen.getByText("a")).toBeTruthy();
  await fireEvent.press(screen.getByTestId("review-reveal"));

  await reviewOnWidget("a");

  expect(screen.getByText("b")).toBeTruthy();
  expect(screen.getByTestId("review-reveal")).toBeTruthy();
  expect(screen.getByText("0/2")).toBeTruthy();

  await reviewOnWidget("b");
  await reviewOnWidget("c");

  expect(screen.getByText("finished 0")).toBeTruthy();
});

it("opens the word that was tapped on the widget", async () => {
  params.mockReturnValue({ card: "b" });
  const { rerender } = await render(<ReviewScreen />);
  expect(screen.getByText("b")).toBeTruthy();

  params.mockReturnValue({ card: "c" });
  await rerender(<ReviewScreen />);

  expect(screen.getByText("c")).toBeTruthy();
  expect(screen.getByText("0/3")).toBeTruthy();
});

it("still counts the cards reviewed in the session itself", async () => {
  await render(<ReviewScreen />);
  await fireEvent.press(screen.getByTestId("review-reveal"));
  await fireEvent.press(screen.getByTestId("rate-good"));

  expect(screen.getByText("b")).toBeTruthy();
  expect(screen.getByText("1/3")).toBeTruthy();
});
