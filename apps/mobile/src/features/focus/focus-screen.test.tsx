import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AppState } from "react-native";

import { SESSION_MS, useFocusStore } from "@/lib/focus/focus-store";
import i18n from "@/lib/i18n";

import { FocusScreen } from "./focus-screen";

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
