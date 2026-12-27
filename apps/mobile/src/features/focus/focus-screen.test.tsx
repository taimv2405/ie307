import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AppState } from "react-native";

import {
  SESSION_MS,
  useFocusStore,
  WORD_TARGET,
} from "@/lib/focus/focus-store";
import i18n from "@/lib/i18n";

import { FocusScreen } from "./focus-screen";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: { push: (route: unknown) => mockPush(route) },
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);

const start = new Date(2026, 11, 27, 10).getTime();

beforeEach(async () => {
  await i18n.changeLanguage("vi");
  jest.useFakeTimers({ now: start });
  useFocusStore.setState({ active: null, journal: [] });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function startSession() {
  await render(<FocusScreen />);
  await fireEvent.press(screen.getByTestId("focus-custom"));
  await fireEvent.changeText(
    screen.getByTestId("focus-goal"),
    "  Ôn 10 từ N4  ",
  );
  await fireEvent.press(screen.getByTestId("focus-start"));
  expect(screen.getByText("15:00")).toBeOnTheScreen();
}

it("requires a goal and keeps time across pauses, leaving the screen and reopening it", async () => {
  await startSession();
  await act(() => jest.advanceTimersByTime(30_000));
  await fireEvent.press(screen.getByTestId("focus-toggle"));
  jest.setSystemTime(start + 90_000);
  expect(screen.getByText("14:30")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("focus-toggle"));
  await screen.unmount();
  jest.setSystemTime(start + 150_000);
  await render(<FocusScreen />);
  expect(screen.getByText("13:30")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("focus-finish"));
  expect(screen.getByText("01:30")).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByTestId("focus-note"), "Đã ôn 6 từ");
  await screen.unmount();
  await render(<FocusScreen />);
  expect(screen.getByDisplayValue("Đã ôn 6 từ")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("focus-incomplete"));
  expect(screen.getByText("Đã ôn 6 từ")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Học tiếp"));
  expect(screen.getByText("Ôn 10 từ N4")).toBeOnTheScreen();
  expect(screen.getByText("15:00")).toBeOnTheScreen();
});

it("caps a background session at its deadline and saves it only once", async () => {
  let foreground: (() => void) | undefined;
  jest
    .spyOn(AppState, "addEventListener")
    .mockImplementation((_event, callback) => {
      foreground = () => callback("active");
      return { remove: jest.fn() };
    });
  await startSession();
  jest.setSystemTime(start + SESSION_MS + 60_000);
  await act(() => foreground?.());
  expect(screen.getByText("Tổng kết phiên học")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("focus-complete"));
  useFocusStore.getState().actions.save(true);
  expect(useFocusStore.getState().journal).toEqual([
    {
      goal: "Ôn 10 từ N4",
      note: "",
      completed: true,
      elapsedMs: SESSION_MS,
      finishedAt: start + SESSION_MS,
    },
  ]);
  expect(screen.getByText("1/1")).toBeOnTheScreen();
});

it("prevents empty or overlapping sessions and shows only the last seven calendar days", async () => {
  const { actions } = useFocusStore.getState();
  actions.start("   ");
  expect(useFocusStore.getState().active).toBeNull();
  actions.start("Ôn từ");
  actions.start("Đọc");
  expect(useFocusStore.getState().active?.goal).toBe("Ôn từ");
  actions.finish();
  actions.save(true);
  jest.setSystemTime(new Date(2027, 0, 3, 9));
  await render(<FocusScreen />);
  expect(screen.queryByText("Ôn từ")).toBeNull();
});

it("opens the selected vocabulary quiz and derives completion from distinct correct answers", async () => {
  await render(<FocusScreen />);
  await fireEvent.press(screen.getByTestId("focus-level-N4"));
  await fireEvent.press(screen.getByTestId("focus-start"));
  await fireEvent.press(screen.getByTestId("focus-quiz"));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: "/study-quiz",
    params: { level: "N4", category: "vocab" },
  });
  const { actions } = useFocusStore.getState();
  await act(() => {
    actions.recordWordAnswer("N5", "wrong-level", true);
    actions.recordWordAnswer("N4", "one", true);
    actions.recordWordAnswer("N4", "one", true);
    actions.pause();
    actions.recordWordAnswer("N4", "paused", true);
  });
  expect(screen.getByText("Đúng 1/10 từ")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("focus-toggle"));
  await act(() => {
    for (let i = 1; i < WORD_TARGET; i++)
      actions.recordWordAnswer("N4", String(i), true);
    actions.recordWordAnswer("N4", "extra", true);
  });
  await fireEvent.press(screen.getByTestId("focus-finish"));
  expect(screen.queryByTestId("focus-complete")).toBeNull();
  await fireEvent.press(screen.getByTestId("focus-save"));
  expect(screen.getByText("Đúng 10/10 từ")).toBeOnTheScreen();
  expect(useFocusStore.getState().journal[0]?.completed).toBe(true);
});

it("cannot claim completion by writing a note or answering after the deadline", () => {
  const { actions } = useFocusStore.getState();
  actions.start({ level: "N4" });
  jest.setSystemTime(start + SESSION_MS);
  actions.recordWordAnswer("N4", "late", true);
  actions.setNote("Đã học đủ 10 từ");
  actions.save(true);
  expect(useFocusStore.getState().journal[0]).toMatchObject({
    completed: false,
    goal: { level: "N4", correctIds: [] },
  });
});

it("opens missed words from the summary and the saved journal", async () => {
  const { actions } = useFocusStore.getState();
  actions.start({ level: "N4" });
  actions.recordWordAnswer("N4", "s-n4-v01", false);
  actions.recordWordAnswer("N5", "wrong-level", false);
  actions.pause();
  actions.recordWordAnswer("N4", "paused", false);
  actions.finish();
  await render(<FocusScreen />);
  expect(screen.getByText("Ôn từ sai · 0/1")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("focus-review"));
  expect(mockPush).toHaveBeenLastCalledWith({
    pathname: "/study-quiz",
    params: { review: "active", category: "vocab", level: "N4" },
  });
  await fireEvent.press(screen.getByTestId("focus-save"));
  await fireEvent.press(screen.getByTestId("focus-review"));
  expect(mockPush).toHaveBeenLastCalledWith({
    pathname: "/study-quiz",
    params: { review: String(start), category: "vocab", level: "N4" },
  });
});

it("restores a running session from storage and counts time spent outside the app", async () => {
  const { actions } = useFocusStore.getState();
  actions.start({ level: "N4" });
  actions.recordWordAnswer("N4", "known", true);
  actions.recordWordAnswer("N4", "missed", false);
  actions.setNote("Ôn lại");

  const { name, storage } = useFocusStore.persist.getOptions();
  const saved = await storage!.getItem(name!);
  expect(saved).not.toBeNull();
  // Resetting the live store also writes to storage. Restore the snapshot from before shutdown.
  useFocusStore.setState({ active: null, journal: [] });
  await storage!.setItem(name!, saved!);
  jest.setSystemTime(start + 90_000);
  await useFocusStore.persist.rehydrate();

  expect(useFocusStore.getState().active).toMatchObject({
    deadline: start + SESSION_MS,
    note: "Ôn lại",
    goal: { level: "N4", correctIds: ["known"], missedIds: ["missed"] },
  });
  await render(<FocusScreen />);
  expect(screen.getByText("13:30")).toBeOnTheScreen();
  await screen.unmount();

  jest.setSystemTime(start + SESSION_MS + 60_000);
  await render(<FocusScreen />);
  expect(screen.getByText("Tổng kết phiên học")).toBeOnTheScreen();
  expect(screen.getByDisplayValue("Ôn lại")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("focus-save"));
  expect(useFocusStore.getState().journal[0]).toMatchObject({
    elapsedMs: SESSION_MS,
    finishedAt: start + SESSION_MS,
    completed: false,
  });
});
