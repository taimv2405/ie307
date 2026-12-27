import type { ExamQuestion } from "@ie307/contracts";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { BackHandler } from "react-native";

import {
  useActiveExamSessionStore,
  useExamDraftStore,
} from "@/lib/exam/exam-session";
import { useExamProgressStore } from "@/lib/exam/exam-store";
import i18n from "@/lib/i18n";

import { getQuestionsBySection } from "./data/question-bank";
import { ExamSessionScreen } from "./exam-session-screen";

const mockBack = jest.fn();

jest.mock("expo-router", () => ({
  router: { canGoBack: () => true, back: () => mockBack() },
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
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => jest.fn(),
  stopPronunciation: jest.fn(),
}));

const questions = getQuestionsBySection("N5", "vocab").slice(0, 3);
const START = new Date(2026, 11, 27, 9, 0, 0);

function start(mode: "mock" | "vocab" = "mock") {
  useActiveExamSessionStore.getState().startSession({
    level: "N5",
    mode,
    questions,
    timeLimitSec: mode === "mock" ? 180 : null,
  });
}

function getDrafts() {
  return useExamDraftStore.getState().drafts;
}

function getUnsent() {
  return useExamProgressStore.getState().unsent;
}

beforeEach(async () => {
  jest.useFakeTimers({ now: START });
  jest.clearAllMocks();
  await i18n.changeLanguage("en");
  useExamDraftStore.setState({ drafts: [] });
  useExamProgressStore.setState({
    attempts: [],
    mistakeIds: [],
    correctIds: [],
    unsent: [],
  });
  useActiveExamSessionStore.getState().clearSession();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("the text of a question", () => {
  function startWithPassage(section: "grammar" | "listening") {
    const passage = "きのうは 雨（１）、うちに いました。";
    useActiveExamSessionStore.getState().startSession({
      level: "N5",
      mode: "mock",
      questions: [{ ...questions[0]!, section, prompt: "（１）", passage }],
      timeLimitSec: 180,
    });
    return passage;
  }

  it("is there for a grammar question about a blank in it", async () => {
    const passage = startWithPassage("grammar");
    await render(<ExamSessionScreen />);
    expect(screen.getByText(passage)).toBeOnTheScreen();
  });

  it("stays hidden for listening, where it is the transcript", async () => {
    const passage = startWithPassage("listening");
    await render(<ExamSessionScreen />);
    expect(screen.queryByText(passage)).toBeNull();
  });
});

describe("listening to a question", () => {
  function startWithType(
    mode: "mock" | "vocab",
    questionType: ExamQuestion["questionType"],
  ) {
    useActiveExamSessionStore.getState().startSession({
      level: "N5",
      mode,
      questions: [{ ...questions[0]!, questionType }],
      timeLimitSec: null,
    });
  }

  it("is there when hearing it gives nothing away", async () => {
    startWithType("mock", "PARAPHRASE");
    await render(<ExamSessionScreen />);
    expect(screen.getByText("Listen to sentence")).toBeOnTheScreen();
  });

  it("waits for the answer when the reading is what is asked", async () => {
    startWithType("vocab", "KANJI_READING");
    await render(<ExamSessionScreen />);
    expect(screen.queryByText("Listen to sentence")).toBeNull();

    await fireEvent.press(screen.getByTestId("exam-option-0"));
    expect(screen.getByText("Listen to sentence")).toBeOnTheScreen();
  });

  it("stays away in a mock exam, where answers can still change", async () => {
    startWithType("mock", "KANJI_READING");
    await render(<ExamSessionScreen />);
    await fireEvent.press(screen.getByTestId("exam-option-0"));
    expect(screen.queryByText("Listen to sentence")).toBeNull();
  });
});

describe("leaving an exam", () => {
  it("does not ask while there is nothing to lose", async () => {
    start();
    await render(<ExamSessionScreen />);
    await fireEvent.press(screen.getByTestId("exam-close"));

    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(getDrafts()).toEqual([]);
  });

  it("stays on screen while it closes", async () => {
    start();
    await render(<ExamSessionScreen />);
    await fireEvent.press(screen.getByTestId("exam-option-1"));
    await fireEvent.press(screen.getByTestId("exam-close"));
    await fireEvent.press(screen.getByTestId("exam-leave-save"));

    expect(useActiveExamSessionStore.getState().session).toBeNull();
    expect(screen.getByText("Question 1 / 3")).toBeOnTheScreen();
    expect(screen.queryByText("Leave this exam?")).toBeNull();
  });

  it("keeps the answers and the time, and goes on from there", async () => {
    start();
    const view = await render(<ExamSessionScreen />);
    await fireEvent.press(screen.getByTestId("exam-option-1"));
    await fireEvent.press(screen.getByTestId("exam-next"));
    await act(() => jest.advanceTimersByTime(60_000));

    await fireEvent.press(screen.getByTestId("exam-close"));
    expect(mockBack).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("exam-leave-save"));
    expect(mockBack).toHaveBeenCalledTimes(1);
    await view.unmount();

    const [draft] = getDrafts();
    expect(draft?.progress).toEqual({
      index: 1,
      answers: { [questions[0]!.id]: 1 },
      flaggedIds: [],
      spentSec: 60,
    });

    // An hour away from the exam costs no time.
    jest.setSystemTime(new Date(START.getTime() + 3_600_000));
    useActiveExamSessionStore.getState().resumeDraft(draft!);
    await render(<ExamSessionScreen />);
    expect(screen.getByText("Question 2 / 3")).toBeOnTheScreen();
    expect(screen.getByTestId("exam-timer")).toHaveTextContent("2:00");
  });

  it("keeps a draft that can be read when the clock is set back", async () => {
    start();
    await render(<ExamSessionScreen />);
    jest.setSystemTime(new Date(START.getTime() - 3_600_000));
    await fireEvent.press(screen.getByTestId("exam-option-0"));

    expect(getDrafts()[0]?.progress.spentSec).toBe(0);
  });

  it("forgets an exam that is thrown away", async () => {
    start();
    await render(<ExamSessionScreen />);
    await fireEvent.press(screen.getByTestId("exam-option-0"));
    expect(getDrafts()).toHaveLength(1);

    await fireEvent.press(screen.getByTestId("exam-close"));
    await fireEvent.press(screen.getByTestId("exam-leave-discard"));
    expect(getDrafts()).toEqual([]);
    expect(useExamProgressStore.getState().attempts).toEqual([]);
  });

  it("asks on the back button of the phone too", async () => {
    let goBack = (): unknown => false;
    jest
      .spyOn(BackHandler, "addEventListener")
      .mockImplementation((_name, handler) => {
        goBack = () => handler({} as Parameters<typeof handler>[0]);
        return { remove: jest.fn() };
      });
    start();
    await render(<ExamSessionScreen />);
    await fireEvent.press(screen.getByTestId("exam-option-0"));

    let handled: unknown;
    await act(() => {
      handled = goBack();
    });
    expect(handled).toBe(true);
    expect(screen.getByText("Leave this exam?")).toBeOnTheScreen();
    expect(mockBack).not.toHaveBeenCalled();
  });
});

describe("handing in a mock exam", () => {
  it("shows what is unanswered or marked first", async () => {
    start();
    await render(<ExamSessionScreen />);
    await fireEvent.press(screen.getByTestId("exam-option-0"));
    await fireEvent.press(screen.getByTestId("exam-flag"));
    await fireEvent.press(screen.getByTestId("exam-next"));
    await fireEvent.press(screen.getByTestId("exam-next"));
    await fireEvent.press(screen.getByTestId("exam-finish-questions"));

    expect(
      screen.getByText("2 questions have no answer yet"),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Question 1, Answered, Marked" }),
    ).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Question 2, Unanswered" }),
    );
    expect(screen.getByText("Question 2 / 3")).toBeOnTheScreen();
    expect(getUnsent()).toEqual([]);

    await fireEvent.press(screen.getByTestId("exam-open-overview"));
    await fireEvent.press(screen.getByTestId("exam-submit"));
    expect(getUnsent()).toHaveLength(1);
    expect(getDrafts()).toEqual([]);
  });

  it("hands in when the time is up, also after time in the background", async () => {
    start();
    await render(<ExamSessionScreen />);
    await fireEvent.press(
      screen.getByTestId(`exam-option-${questions[0]!.correctIndex}`),
    );

    // Timers stand still in the background while the clock goes on.
    jest.setSystemTime(new Date(START.getTime() + 600_000));
    await act(() => jest.advanceTimersByTime(1000));

    expect(getUnsent()).toEqual([
      expect.objectContaining({
        correct: 1,
        total: 3,
        durationSec: 180,
        correctQuestionIds: [questions[0]!.id],
      }),
    ]);
    expect(screen.getByText("33%")).toBeOnTheScreen();
  });
});

describe("the result", () => {
  async function handIn() {
    start();
    await render(<ExamSessionScreen />);
    await fireEvent.press(
      screen.getByTestId(`exam-option-${questions[0]!.correctIndex}`),
    );
    await fireEvent.press(screen.getByTestId("exam-open-overview"));
    await fireEvent.press(screen.getByTestId("exam-submit"));
  }

  it("keeps the numbers of the questions when only mistakes are shown", async () => {
    await handIn();
    expect(screen.getByText(/^#1 /)).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Wrong (2)"));
    expect(screen.queryByText(/^#1 /)).toBeNull();
    expect(screen.getByText(/^#2 /)).toBeOnTheScreen();
    expect(screen.getByText(/^#3 /)).toBeOnTheScreen();
  });

  it("starts again with the mistakes or with everything", async () => {
    await handIn();
    await fireEvent.press(screen.getByTestId("exam-retry-mistakes"));
    expect(screen.getByText("Question 1 / 2")).toBeOnTheScreen();
    expect(useActiveExamSessionStore.getState().session?.mode).toBe("mistakes");
  });
});

describe("practice", () => {
  it("shows the answer at once and needs no overview", async () => {
    start("vocab");
    await render(<ExamSessionScreen />);
    expect(screen.queryByTestId("exam-flag")).toBeNull();

    for (const [index, { correctIndex }] of questions.entries()) {
      await fireEvent.press(screen.getByTestId(`exam-option-${correctIndex}`));
      expect(screen.getByTestId("exam-explanation")).toBeOnTheScreen();
      await fireEvent.press(
        screen.getByTestId(
          index === questions.length - 1
            ? "exam-finish-questions"
            : "exam-next",
        ),
      );
    }
    expect(screen.getByText("100%")).toBeOnTheScreen();
    expect(useExamProgressStore.getState().correctIds).toHaveLength(3);
  });
});
