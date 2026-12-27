import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";

import i18n from "@/lib/i18n";
import {
  getKanjiStrokes,
  KANJI_SIZE,
  type Point,
  spreadPoints,
} from "@/lib/kanji/strokes";
import { useStudyProgressStore } from "@/lib/study/study-store";

import { STUDY_BY_LEVEL } from "../data";
import { WritingScreen } from "./writing-screen";

type Pan = {
  enabled: boolean;
  onBegin: (at: Point) => void;
  onUpdate: (at: Point) => void;
  onFinalize: (event: { canceled: boolean }) => void;
};

let mockPan: Pan;
let mockParams: Record<string, string> = {};
const mockReplace = jest.fn();

jest.mock("react-native-reanimated", () => {
  const { View } = jest.requireActual("react-native");
  const { useState } = jest.requireActual("react");
  const same = (value: unknown) => value;
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: () => () => null },
    cubicBezier: () => "ease",
    Easing: { linear: same, quad: same, cubic: same, out: same, inOut: same },
    interpolate: () => 0,
    useReducedMotion: () => true,
    useAnimatedProps: () => ({}),
    useSharedValue: (initial: unknown) =>
      useState(() => {
        let value = initial;
        return { get: () => value, set: (next: unknown) => (value = next) };
      })[0],
    withDelay: (_: number, value: unknown) => value,
    withRepeat: same,
    withTiming: same,
  };
});
jest.mock("react-native-worklets", () => ({
  scheduleOnRN: (run: (...args: unknown[]) => void, ...args: unknown[]) =>
    run(...args),
}));
jest.mock("react-native-gesture-handler", () => ({
  GestureDetector: ({ children }: { children: ReactNode }) => children,
  usePanGesture: (pan: Pan) => {
    mockPan = pan;
    return {};
  },
}));
jest.mock("react-native-svg", () => {
  const { View } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: ({ children }: { children: ReactNode }) => <View>{children}</View>,
    Circle: () => null,
    Path: () => null,
  };
});
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("expo-router", () => ({
  router: {
    canGoBack: () => false,
    replace: (target: unknown) => mockReplace(target),
  },
  useLocalSearchParams: () => mockParams,
}));
jest.mock("@/components/confetti", () => {
  const { View } = jest.requireActual("react-native");
  return { Confetti: () => <View testID="confetti" /> };
});
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => jest.fn(),
}));

/** 人 has two strokes, 日 has four. */
const PERSON = "s-n5-k02";
const deck = STUDY_BY_LEVEL.N5.kanji;
const [left, right] = getKanjiStrokes("人").map(({ points }) => points);
const PAD = 300;

async function show(params: Record<string, string> = {}) {
  mockParams = { level: "N5", id: PERSON, ...params };
  await render(<WritingScreen />);
  await fireEvent(screen.getByTestId("writing-room"), "layout", {
    nativeEvent: {
      layout: { x: 0, y: 0, width: PAD + 32, height: PAD + 100 },
    },
  });
}

async function draw(points: readonly Point[], canceled = false) {
  const [first, ...rest] = points.map(({ x, y }) => ({
    x: (x / KANJI_SIZE) * PAD,
    y: (y / KANJI_SIZE) * PAD,
  }));
  await act(async () => {
    mockPan.onBegin(first);
    rest.forEach((at) => mockPan.onUpdate(at));
    mockPan.onFinalize({ canceled });
  });
}

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID));
const getMessage = () => screen.getByTestId("writing-message");
const getPlace = () => screen.getByTestId("writing-place");
const getWritten = () => useStudyProgressStore.getState().writtenIds;

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage("en");
  useStudyProgressStore.setState({ learnedIds: [], writtenIds: [] });
});

describe("WritingScreen", () => {
  it("follows the model first and then writes from memory", async () => {
    await show();
    expect(screen.getByText("Write N5 kanji")).toBeOnTheScreen();
    expect(getPlace()).toHaveTextContent("Stroke 1/2");
    await draw(left);
    expect(getPlace()).toHaveTextContent("Stroke 2/2");
    await draw(right);
    expect(getMessage()).toHaveTextContent(
      "Nice! Now write it without looking.",
    );
    // Following the model is not writing from memory.
    expect(getWritten()).toEqual([]);

    await press("writing-next");
    expect(screen.getByRole("radio", { name: "From memory" })).toBeChecked();
    await draw(left);
    await draw(right);
    expect(getMessage()).toHaveTextContent(
      "Every stroke right, you know this one!",
    );
    expect(getWritten()).toEqual([PERSON]);
    expect(screen.getByTestId("writing-count")).toHaveTextContent(
      `1/${deck.length} written`,
    );
    expect(screen.queryByTestId("confetti")).toBeNull();

    await press("writing-next");
    expect(screen.getByText(new RegExp(deck[2].hanViet))).toBeOnTheScreen();
    expect(
      screen.getByRole("radio", { name: "Follow the model" }),
    ).toBeChecked();
  });

  it("says what is wrong with a stroke and waits for the right one", async () => {
    await show();
    await draw([...left].reverse());
    expect(getMessage()).toHaveTextContent(
      "That is stroke 1, but the other way round.",
    );
    await draw(right);
    expect(getMessage()).toHaveTextContent(
      "That one comes later, now it is stroke 1.",
    );
    await draw(
      spreadPoints([
        { x: 90, y: 90 },
        { x: 90, y: 10 },
      ]),
    );
    expect(getMessage()).toHaveTextContent("Not quite stroke 1, try again.");
    expect(getPlace()).toHaveTextContent("Stroke 1/2");
    await draw(left);
    expect(getPlace()).toHaveTextContent("Stroke 2/2");
  });

  it("does not take a touch or a gesture that was taken away", async () => {
    await show();
    await draw([left[0], left[0]]);
    await draw([...left].reverse(), true);
    await draw(left, true);
    expect(getPlace()).toHaveTextContent("Stroke 1/2");
    expect(getMessage()).toHaveTextContent(
      "Start at the dot and follow the model stroke.",
    );
  });

  it("shows a stroke that was missed twice, which does not count", async () => {
    await show();
    await press("segment-recall");
    await draw(right);
    expect(getMessage()).toHaveTextContent(
      "That one comes later, now it is stroke 1.",
    );
    await draw(right);
    expect(getMessage()).toHaveTextContent(
      "That one comes later, now it is stroke 1. Follow the model stroke.",
    );
    await draw(left);
    await draw(right);
    expect(getMessage()).toHaveTextContent(
      "Done! Write it once more without a hint to know it.",
    );
    expect(getWritten()).toEqual([]);

    // One miss is not a hint yet.
    await press("writing-again");
    await draw(right);
    await draw(left);
    await draw(right);
    expect(getMessage()).toHaveTextContent("You know it! 1 try was not right.");
    expect(getWritten()).toEqual([PERSON]);
  });

  it("shows the strokes in order, which does not count either", async () => {
    await show();
    await press("segment-recall");
    await press("writing-watch");
    expect(getPlace()).toHaveTextContent("2 strokes");
    expect(mockPan.enabled).toBe(false);

    await press("writing-watch");
    expect(mockPan.enabled).toBe(true);
    await draw(left);
    await draw(right);
    expect(getWritten()).toEqual([]);

    await press("writing-again");
    await draw(left);
    await draw(right);
    expect(getWritten()).toEqual([PERSON]);
  });

  it("gives the paper back when all strokes were shown", async () => {
    jest.useFakeTimers();
    await show();
    await press("writing-watch");
    await act(async () => jest.advanceTimersByTime(10_000));
    expect(getPlace()).toHaveTextContent("Stroke 1/2");
    expect(mockPan.enabled).toBe(true);
    jest.useRealTimers();
  });

  it("starts over on a new sheet", async () => {
    await show();
    await draw(left);
    await press("writing-clear");
    expect(getPlace()).toHaveTextContent("Stroke 1/2");
  });

  it("hides the kanji that is to be remembered", async () => {
    await show();
    const button = screen.getByTestId(`writing-kanji-${PERSON}`);
    expect(button).toHaveTextContent("人");
    await press("segment-recall");
    expect(button).toHaveTextContent("?");
    expect(button).toHaveAccessibleName("NHÂN");
    await draw(left);
    await draw(right);
    expect(button).toHaveTextContent("人");
    expect(button).toHaveAccessibleName("人, written from memory");
  });

  it("opens on the first kanji that is not written yet", async () => {
    useStudyProgressStore.setState({ writtenIds: [deck[0].id] });
    await show({ id: "" });
    expect(screen.getByTestId(`writing-kanji-${deck[1].id}`)).toBeSelected();
    // A written one can be picked again, and it starts from memory.
    await press(`writing-kanji-${deck[0].id}`);
    expect(screen.getByRole("radio", { name: "From memory" })).toBeChecked();
  });

  it("celebrates the last kanji of the level once", async () => {
    useStudyProgressStore.setState({
      writtenIds: deck.map(({ id }) => id).filter((id) => id !== PERSON),
    });
    await show();
    await press("segment-recall");
    await draw(left);
    await draw(right);
    expect(getMessage()).toHaveTextContent(
      `You can write all ${deck.length} N5 kanji now!`,
    );
    expect(screen.getByTestId("confetti")).toBeOnTheScreen();

    await press("writing-again");
    await draw(left);
    await draw(right);
    expect(getMessage()).toHaveTextContent(
      "Every stroke right, you know this one!",
    );
    expect(screen.queryByTestId("confetti")).toBeNull();
  });

  it("goes back to the study tab when it was opened from a link", async () => {
    await show({ level: "?" });
    expect(screen.getByText("Write N5 kanji")).toBeOnTheScreen();
    await press("writing-close");
    expect(mockReplace).toHaveBeenCalledWith("/study");
  });
});
