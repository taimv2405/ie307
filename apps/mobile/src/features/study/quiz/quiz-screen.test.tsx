import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";

import i18n from "@/lib/i18n";
import { useStudyProgressStore } from "@/lib/study/study-store";

import { STUDY_BY_LEVEL } from "../data";
import type { QuizQuestion } from "./build-quiz";
import { QuizScreen } from "./quiz-screen";

const mockBack = jest.fn();
const mockBuildQuiz = jest.fn();

jest.mock("expo-router", () => ({
  router: { canGoBack: () => true, back: () => mockBack() },
  useLocalSearchParams: () => ({ level: "N5", category: "kanji" }),
}));
jest.mock("./build-quiz", () => ({ buildQuiz: () => mockBuildQuiz() }));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("react-native-safe-area-context", () => {
  const { View } = jest.requireActual("react-native");
  return {
    SafeAreaView: ({ children }: { children: ReactNode }) => (
      <View>{children}</View>
    ),
  };
});
jest.mock("@/components/confetti", () => {
  const { View } = jest.requireActual("react-native");
  return { Confetti: () => <View testID="confetti" /> };
});
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => jest.fn(),
}));

const [first, second] = STUDY_BY_LEVEL.N5.kanji;
const quiz = [first!, second!].map((item): QuizQuestion => ({
  item,
  asks: "meaning",
  prompt: item.character,
  options: [item.meaningEn, "Something else"],
  correctIndex: 0,
}));

beforeEach(async () => {
  jest.clearAllMocks();
  mockBuildQuiz.mockReturnValue(quiz);
  await i18n.changeLanguage("en");
  useStudyProgressStore.setState({ learnedIds: [first!.id, second!.id] });
});

async function answer(option: number) {
  await fireEvent.press(screen.getByTestId(`quiz-option-${option}`));
  await fireEvent.press(screen.getByTestId("quiz-next"));
}

describe("QuizScreen", () => {
  it("puts a mastered card that was missed back into the cards to learn", async () => {
    await render(<QuizScreen />);
    expect(screen.getByText("N5 Kanji quiz")).toBeOnTheScreen();
    await answer(1);
    await answer(0);

    expect(screen.getByText("1 / 2 right")).toBeOnTheScreen();
    expect(screen.getByText(first!.character)).toBeOnTheScreen();
    expect(screen.queryByText(second!.character)).toBeNull();
    expect(screen.getByText(/^1 mastered card you missed/)).toBeOnTheScreen();
    expect(useStudyProgressStore.getState().learnedIds).toEqual([second!.id]);
  });

  it("counts only the first answer", async () => {
    await render(<QuizScreen />);
    await fireEvent.press(screen.getByTestId("quiz-option-0"));
    await fireEvent.press(screen.getByTestId("quiz-option-1"));
    expect(useStudyProgressStore.getState().learnedIds).toHaveLength(2);
  });

  it("celebrates when all are right and can start over", async () => {
    await render(<QuizScreen />);
    await answer(0);
    await answer(0);
    expect(screen.getByText("All right!")).toBeOnTheScreen();
    expect(screen.getByTestId("confetti")).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("quiz-again"));
    expect(screen.getByText("1 / 2")).toBeOnTheScreen();
    expect(mockBuildQuiz).toHaveBeenCalledTimes(2);
  });
});
