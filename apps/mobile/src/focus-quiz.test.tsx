import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { FocusScreen } from "@/features/focus/focus-screen";
import { STUDY_BY_LEVEL } from "@/features/study/data";
import { QuizScreen } from "@/features/study/quiz/quiz-screen";
import { useFocusStore } from "@/lib/focus/focus-store";
import i18n from "@/lib/i18n";

const mockBack = jest.fn();
const mockBuildQuiz = jest.fn();

jest.mock("expo-router", () => ({
  router: { canGoBack: () => true, back: () => mockBack() },
  useLocalSearchParams: () => ({ level: "N5", category: "vocab" }),
}));
jest.mock("@/features/study/quiz/build-quiz", () => ({
  buildQuiz: () => mockBuildQuiz(),
}));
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

async function answer(option: number) {
  await fireEvent.press(screen.getByTestId(`quiz-option-${option}`));
  await fireEvent.press(screen.getByTestId("quiz-next"));
}

it("keeps the quiz result but excludes answers at and after the focus deadline", async () => {
  await i18n.changeLanguage("en");

  const [word, other] = STUDY_BY_LEVEL.N5.vocab;
  mockBuildQuiz.mockReturnValue(
    [word!, other!].map((item) => ({
      item,
      asks: "meaning",
      prompt: item.word,
      options: [item.meaningEn, "Other"],
      correctIndex: 0,
    })),
  );
  useFocusStore.getState().actions.start({ level: "N5" });

  const deadline = useFocusStore.getState().active!.deadline!;
  await render(<QuizScreen />);
  const now = jest.spyOn(Date, "now").mockReturnValue(deadline);
  try {
    await answer(1);
    now.mockReturnValue(deadline + 1000);
    await answer(0);
    expect(screen.getByText("1 / 2 right")).toBeOnTheScreen();
    expect(screen.getByText(word!.word)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("quiz-done"));
    expect(mockBack).toHaveBeenCalledTimes(1);
    await screen.unmount();
    await render(<FocusScreen />);
    expect(screen.getByTestId("focus-save")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("focus-save"));
    expect(useFocusStore.getState().journal[0]).toMatchObject({
      finishedAt: deadline,
      completed: false,
      goal: { level: "N5", correctIds: [] },
    });
    expect(useFocusStore.getState().journal[0]?.goal).not.toHaveProperty(
      "missedIds",
    );
  } finally {
    now.mockRestore();
  }
});
