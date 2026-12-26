import type { ActivityPhrase, PhraseCard } from "@ie307/contracts";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import type { ReactNode } from "react";

import { useAuthStore } from "@/lib/auth";
import i18n from "@/lib/i18n";
import { EMPTY_TODAY } from "@/lib/today/apply-action";
import { getTodayKey } from "@/lib/today/dates";
import {
  getAccountKey,
  selectAccount,
  usePhraseStore,
  useTodayStore,
} from "@/lib/today/today-store";

import { CardsScreen } from "./cards-screen";
import { UNDO_MS } from "./use-removal";

jest.mock("expo-router", () => ({
  router: { push: jest.fn() },
  Stack: { Title: () => null },
}));
// The rows can also be swiped away, which only a real screen can show.
jest.mock("react-native-reanimated", () => {
  const { FlatList, View } = jest.requireActual("react-native");
  const animation = { duration: () => animation };
  return {
    __esModule: true,
    default: {
      View,
      FlatList,
      createAnimatedComponent: (component: unknown) => component,
    },
    cubicBezier: () => "ease",
    useReducedMotion: () => true,
    useSharedValue: (value: unknown) => ({ get: () => value, set: jest.fn() }),
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    withTiming: jest.fn(),
    Easing: {},
    ReduceMotion: {},
    LinearTransition: animation,
    FadeInDown: animation,
    FadeOutDown: animation,
  };
});
jest.mock("react-native-worklets", () => ({ scheduleOnRN: jest.fn() }));
jest.mock("react-native-gesture-handler", () => ({
  GestureDetector: ({ children }: { children: ReactNode }) => children,
  usePanGesture: jest.fn(),
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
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
const FAR = "2099-01-01";

function phrase(id: string): ActivityPhrase {
  return {
    id,
    activityId: null,
    isFromChat: true,
    text: id,
    pronunciation: null,
    meaning: `nghĩa ${id}`,
    usage: null,
    grammarPattern: null,
    example: { text: id, translation: null, spans: [] },
  };
}

function save(cards: PhraseCard[]) {
  useTodayStore.setState({
    accounts: { [KEY]: { state: { ...EMPTY_TODAY, cards }, pending: [] } },
  });
  usePhraseStore.setState({
    accounts: { [KEY]: cards.map(({ phraseId }) => phrase(phraseId)) },
  });
}

const newWord = (phraseId: string): PhraseCard => ({
  phraseId,
  status: "new",
  stage: 0,
  dueOn: getTodayKey(),
  learnedOn: null,
});
const learned = (phraseId: string, dueOn: string): PhraseCard => ({
  phraseId,
  status: "learning",
  stage: 2,
  dueOn,
  learnedOn: "2026-01-01",
});

const getPending = () => selectAccount(KEY)(useTodayStore.getState()).pending;
const press = (testID: string) =>
  act(async () => fireEvent.press(screen.getByTestId(testID)));

beforeEach(async () => {
  jest.useFakeTimers();
  await i18n.changeLanguage("vi");
  useAuthStore.setState({
    user: { id: "1" } as ReturnType<typeof useAuthStore.getState>["user"],
  });
});
afterEach(() => jest.useRealTimers());

describe("CardsScreen", () => {
  it("starts with what is left for today", async () => {
    save([
      ...Array.from({ length: 12 }, (_, index) => newWord(`新${index}`)),
      learned("今日", getTodayKey()),
      learned("後", FAR),
    ]);
    await render(<CardsScreen />);

    expect(screen.getByText("11")).toBeOnTheScreen();
    expect(screen.getByText("1 từ cần ôn · 10 từ mới")).toBeOnTheScreen();
    expect(screen.getByText(/Còn 2 từ mới để dành/)).toBeOnTheScreen();
    await press("cards-review");
    expect(router.push).toHaveBeenCalledWith("/review");
  });

  it("says when today is done", async () => {
    save([learned("後", FAR)]);
    await render(<CardsScreen />);
    expect(screen.getByText("Xong phần hôm nay")).toBeOnTheScreen();
    expect(screen.queryByTestId("cards-review")).toBeNull();
  });

  it("shows one part of the book, but searches all of it", async () => {
    save([newWord("新しい"), learned("後", FAR)]);
    await render(<CardsScreen />);
    await press("cards-filter-new");
    expect(screen.queryByTestId("card-後")).toBeNull();

    await act(async () =>
      fireEvent.changeText(screen.getByTestId("cards-search"), "後"),
    );
    expect(screen.getByTestId("card-後")).toBeOnTheScreen();
  });

  it("removes a reviewed word only after the time to undo", async () => {
    save([learned("後", FAR), learned("前", FAR)]);
    await render(<CardsScreen />);
    await press("card-後");
    await press("word-remove");
    expect(screen.queryByTestId("card-後")).toBeNull();
    expect(getPending()).toEqual([]);

    await press("cards-undo");
    expect(screen.getByTestId("card-後")).toBeOnTheScreen();

    await press("card-後");
    await press("word-remove");
    await act(async () => jest.advanceTimersByTime(UNDO_MS + 100));
    expect(getPending()).toEqual([{ type: "unsaveWord", phraseId: "後" }]);
    expect(screen.queryByTestId("card-後")).toBeNull();
  });

  it("removes the first word at once when a second one goes", async () => {
    save([learned("後", FAR), learned("前", FAR)]);
    const { unmount } = await render(<CardsScreen />);
    for (const word of ["後", "前"]) {
      await press(`card-${word}`);
      await press("word-remove");
    }
    expect(getPending()).toHaveLength(1);
    await act(async () => unmount());
    expect(getPending()).toEqual([
      { type: "unsaveWord", phraseId: "後" },
      { type: "unsaveWord", phraseId: "前" },
    ]);
  });
});
