import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";

import i18n from "@/lib/i18n";
import { useStudyProgressStore } from "@/lib/study/study-store";

import { STUDY_BY_LEVEL } from "./data";
import { StudyScreen } from "./study-screen";

const mockSpeak = jest.fn();

jest.mock("react-native-reanimated", () => {
  const { View } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: { View },
    cubicBezier: () => "ease",
    interpolate: () => 0,
    useReducedMotion: () => true,
    useSharedValue: () => ({ get: () => 0, set: () => {} }),
    useAnimatedStyle: () => ({}),
  };
});
jest.mock("react-native-worklets", () => ({ scheduleOnRN: jest.fn() }));
jest.mock("react-native-gesture-handler", () => ({
  GestureDetector: ({ children }: { children: ReactNode }) => children,
  usePanGesture: () => ({}),
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("expo-router", () => ({ useScrollToTop: jest.fn() }));
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => mockSpeak,
}));
jest.mock("@/lib/learning/preferences", () => ({
  useLearningPreferences: () => ({ level: "N5" }),
}));

const { kanji, vocab } = STUDY_BY_LEVEL.N5;

function getLearned() {
  return useStudyProgressStore.getState().learnedIds;
}

beforeEach(async () => {
  await i18n.changeLanguage("en");
  useStudyProgressStore.setState({ learnedIds: [] });
});

describe("StudyScreen", () => {
  it("turns the card over to show its meaning", async () => {
    await render(<StudyScreen />);
    expect(screen.getByText("1 / 10")).toBeOnTheScreen();
    expect(screen.queryByText(kanji[0]!.meaningEn)).toBeNull();

    await fireEvent.press(screen.getByTestId("study-card"));
    expect(screen.getByText(kanji[0]!.meaningEn)).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("study-flip-back"));
    expect(screen.queryByText(kanji[0]!.meaningEn)).toBeNull();
  });

  it("keeps what is mastered and moves on to the next card", async () => {
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-mark-learned"));

    expect(getLearned()).toEqual([kanji[0]!.id]);
    expect(screen.getByText("2 / 10")).toBeOnTheScreen();
    expect(screen.getByLabelText("Learned 1/28")).toBeOnTheScreen();
  });

  it("forgets a mastered card that has to be seen again", async () => {
    useStudyProgressStore.setState({ learnedIds: [kanji[0]!.id] });
    await render(<StudyScreen />);
    // The deck opens on what is still to learn.
    expect(screen.getByText("2 / 10")).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(`study-item-${kanji[0]!.id}`));
    expect(screen.getByText("1 / 10")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("study-again"));

    expect(getLearned()).toEqual([]);
    expect(screen.getByText("2 / 10")).toBeOnTheScreen();
  });

  it("takes back the last answer", async () => {
    await render(<StudyScreen />);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();

    await fireEvent.press(screen.getByTestId("study-mark-learned"));
    await fireEvent.press(screen.getByRole("button", { name: "Undo" }));

    expect(getLearned()).toEqual([]);
    expect(screen.getByText("1 / 10")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("keeps a card mastered when seeing it again is taken back", async () => {
    useStudyProgressStore.setState({ learnedIds: [kanji[0]!.id] });
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId(`study-item-${kanji[0]!.id}`));
    await fireEvent.press(screen.getByTestId("study-again"));
    expect(getLearned()).toEqual([]);

    await fireEvent.press(screen.getByRole("button", { name: "Undo" }));
    expect(getLearned()).toEqual([kanji[0]!.id]);
    expect(screen.getByText("1 / 10")).toBeOnTheScreen();
  });

  it("only takes back an answer in the deck it was given in", async () => {
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-mark-learned"));

    await fireEvent.press(screen.getByTestId("study-cat-vocab"));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();

    await fireEvent.press(screen.getByTestId("study-cat-kanji"));
    expect(screen.getByRole("button", { name: "Undo" })).toBeOnTheScreen();
  });

  it("lists what matches the search and counts it on every tab", async () => {
    await render(<StudyScreen />);
    const search = screen.getByTestId("study-search");
    await fireEvent.changeText(search, vocab[0]!.word);
    expect(screen.queryByTestId("study-card")).toBeNull();
    expect(screen.getByText("No matching items found.")).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Vocab (1)"));
    expect(screen.getByText(vocab[0]!.meaningEn)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(vocab[0]!.exampleJp));
    expect(mockSpeak).toHaveBeenCalledWith(vocab[0]!.exampleJp);
  });
});
