import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";

import i18n from "@/lib/i18n";
import { useStudyProgressStore } from "@/lib/study/study-store";

import { STUDY_BY_LEVEL } from "./data";
import { StudyScreen } from "./study-screen";

const mockSpeak = jest.fn();
const mockPush = jest.fn();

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
jest.mock("expo-router", () => ({
  router: { push: (target: unknown) => mockPush(target) },
  useScrollToTop: jest.fn(),
}));
jest.mock("@/components/confetti", () => {
  const { View } = jest.requireActual("react-native");
  return { Confetti: () => <View testID="confetti" /> };
});
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => mockSpeak,
}));
jest.mock("@/lib/learning/level", () => ({
  useLearningLevel: () => "N5",
}));

const { kanji, vocab, grammar } = STUDY_BY_LEVEL.N5;
const count = kanji.length;

function getLearned() {
  return useStudyProgressStore.getState().learnedIds;
}

beforeEach(async () => {
  await i18n.changeLanguage("en");
  useStudyProgressStore.setState({ learnedIds: [], writtenIds: [] });
});

describe("StudyScreen", () => {
  it("opens the JLPT focus session from Study", async () => {
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-focus"));
    expect(mockPush).toHaveBeenCalledWith("/focus");
  });

  it("turns the card over to show its meaning", async () => {
    await render(<StudyScreen />);
    expect(screen.getByText(`1 / ${count}`)).toBeOnTheScreen();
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
    expect(screen.getByText(`2 / ${count}`)).toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        `Learned 1/${count + vocab.length + grammar.length}`,
      ),
    ).toBeOnTheScreen();
  });

  it("forgets a mastered card that has to be seen again", async () => {
    useStudyProgressStore.setState({ learnedIds: [kanji[0]!.id] });
    await render(<StudyScreen />);
    // The deck opens on what is still to learn.
    expect(screen.getByText(`1 / ${count - 1}`)).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(`study-item-${kanji[0]!.id}`));
    expect(screen.getByText(`1 / ${count}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("study-again"));

    expect(getLearned()).toEqual([]);
    expect(screen.getByText(`2 / ${count}`)).toBeOnTheScreen();
  });

  it("takes back the last answer", async () => {
    await render(<StudyScreen />);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();

    await fireEvent.press(screen.getByTestId("study-mark-learned"));
    await fireEvent.press(screen.getByRole("button", { name: "Undo" }));

    expect(getLearned()).toEqual([]);
    expect(screen.getByText(`1 / ${count}`)).toBeOnTheScreen();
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
    expect(screen.getByText(`1 / ${count}`)).toBeOnTheScreen();
  });

  it("only takes back an answer in the deck it was given in", async () => {
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-mark-learned"));

    await fireEvent.press(screen.getByTestId("study-cat-vocab"));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();

    await fireEvent.press(screen.getByTestId("study-cat-kanji"));
    expect(screen.getByRole("button", { name: "Undo" })).toBeOnTheScreen();
  });

  it("offers what is left once every card was answered", async () => {
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-again"));
    for (let answered = 1; answered < count; answered++) {
      await fireEvent.press(screen.getByTestId("study-mark-learned"));
    }
    expect(screen.queryByTestId("study-card")).toBeNull();
    expect(
      screen.getByText(`Kanji: ${count - 1} of ${count} mastered`),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Review 1 card again"));
    expect(screen.getByText("1 / 1")).toBeOnTheScreen();
    expect(screen.getByTestId("study-card")).toHaveAccessibleName(
      kanji[0]!.character,
    );
  });

  it("goes on to the next category once all are mastered", async () => {
    useStudyProgressStore.setState({
      learnedIds: kanji.slice(1).map(({ id }) => id),
    });
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-mark-learned"));
    expect(screen.getByText("All Kanji mastered!")).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Continue with Vocab"));
    expect(screen.getByText(`1 / ${vocab.length}`)).toBeOnTheScreen();
  });

  it("celebrates a mastered deck once", async () => {
    useStudyProgressStore.setState({
      learnedIds: kanji.slice(1).map(({ id }) => id),
    });
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-mark-learned"));
    expect(screen.getByTestId("confetti")).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("study-cat-vocab"));
    await fireEvent.press(screen.getByTestId("study-cat-kanji"));
    expect(screen.getByText("All Kanji mastered!")).toBeOnTheScreen();
    expect(screen.queryByTestId("confetti")).toBeNull();
  });

  it("takes back the last answer of a finished deck", async () => {
    useStudyProgressStore.setState({
      learnedIds: kanji.slice(1).map(({ id }) => id),
    });
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-mark-learned"));
    await fireEvent.press(screen.getByRole("button", { name: "Undo" }));

    expect(screen.queryByTestId("study-finished")).toBeNull();
    expect(screen.getByText("1 / 1")).toBeOnTheScreen();
    expect(getLearned()).not.toContain(kanji[0]!.id);
  });

  it("goes through a mastered deck again only when asked to", async () => {
    useStudyProgressStore.setState({ learnedIds: kanji.map(({ id }) => id) });
    await render(<StudyScreen />);
    expect(screen.getByText("All Kanji mastered!")).toBeOnTheScreen();
    expect(screen.queryByTestId("confetti")).toBeNull();

    await fireEvent.press(screen.getByText("Go through them again"));
    expect(screen.getByText(`1 / ${count}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("study-mark-learned"));
    expect(screen.getByText(`2 / ${count}`)).toBeOnTheScreen();
  });

  it("goes through the cards in another order when shuffled", async () => {
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-shuffle"));

    expect(screen.getByRole("switch", { name: "Shuffle" })).toBeChecked();
    expect(screen.getByTestId("study-card")).not.toHaveAccessibleName(
      kanji[0]!.character,
    );

    // Every card comes up once.
    for (let answered = 0; answered < count; answered++) {
      await fireEvent.press(screen.getByTestId("study-mark-learned"));
    }
    expect(screen.getByText("All Kanji mastered!")).toBeOnTheScreen();
  });

  it("filters the cards by whether they are mastered", async () => {
    useStudyProgressStore.setState({ learnedIds: [kanji[1]!.id] });
    await render(<StudyScreen />);

    await fireEvent.press(
      screen.getByRole("radio", { name: `To learn ${count - 1}` }),
    );
    expect(screen.queryByTestId(`study-item-${kanji[1]!.id}`)).toBeNull();
    expect(screen.getByTestId(`study-item-${kanji[0]!.id}`)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("radio", { name: "Mastered 1" }));
    expect(screen.getByTestId(`study-item-${kanji[1]!.id}`)).toBeOnTheScreen();
    expect(screen.queryByTestId(`study-item-${kanji[0]!.id}`)).toBeNull();
  });

  it("opens a quiz about the deck", async () => {
    await render(<StudyScreen />);
    await fireEvent.press(screen.getByTestId("study-cat-vocab"));
    await fireEvent.press(screen.getByTestId("study-quiz"));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/study-quiz",
      params: { level: "N5", category: "vocab" },
    });
  });

  it("opens the paper for the kanji on the card", async () => {
    useStudyProgressStore.setState({ writtenIds: [kanji[3]!.id] });
    await render(<StudyScreen />);
    await fireEvent.press(
      screen.getByRole("button", {
        name: `Practice writing, 1/${count} written`,
      }),
    );
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: "/kanji-writing",
      params: { level: "N5", id: kanji[0]!.id },
    });

    await fireEvent.press(screen.getByTestId("study-mark-learned"));
    await fireEvent.press(screen.getByTestId("study-card"));
    await fireEvent.press(
      screen.getByRole("button", {
        name: `Practice writing ${kanji[1]!.character}`,
      }),
    );
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: "/kanji-writing",
      params: { level: "N5", id: kanji[1]!.id },
    });

    // Only kanji have strokes to learn.
    await fireEvent.press(screen.getByTestId("study-cat-vocab"));
    expect(screen.queryByTestId("study-writing")).toBeNull();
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
