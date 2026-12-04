import { userEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import { act, renderRouter, screen, within } from "expo-router/testing-library";
import { BackHandler, DeviceEventEmitter, View } from "react-native";

import { useDueCount } from "@/features/review/use-due-count";
import i18n from "@/lib/i18n";

jest.mock("@/global.css", () => ({}));

jest.mock("@/components/toast", () => ({ ToastOutlet: () => null }));

jest.mock("react-native-reanimated/mock", () => {
  const { View } =
    jest.requireActual<typeof import("react-native")>("react-native");
  const animation = { reduceMotion: () => animation };
  return {
    __esModule: true,
    default: {
      View,
      createAnimatedComponent: (component: unknown) => component,
    },
    FadeIn: animation,
    FadeOut: animation,
    ReduceMotion: { System: "system" },
  };
});

jest.mock("react-native-mmkv", () => ({
  createMMKV: jest.requireActual<{ createMockMMKV: unknown }>(
    "react-native-mmkv/lib/createMMKV/createMockMMKV",
  ).createMockMMKV,
}));

jest.mock("@/features/review/use-due-count", () => ({
  ...jest.requireActual<object>("@/features/review/use-due-count"),
  useDueCount: jest.fn(() => 0),
}));

const path = jest.requireActual<{
  resolve(...segments: string[]): string;
}>("path");

const APP_DIR = path.resolve(expect.getState().testPath ?? "", "../app");

jest.setTimeout(30_000);

type MeasureFn = (
  callback: (
    x: number,
    y: number,
    width: number,
    height: number,
    pageX: number,
    pageY: number,
  ) => void,
) => void;

const mockedUseDueCount = jest.mocked(useDueCount);

const TABS = [
  {
    testID: "tab-lessons",
    label: "Lessons",
    url: "/",
    screenText: "No lessons yet",
  },
  {
    testID: "tab-words",
    label: "Words",
    url: "/words",
    screenText: "No words yet",
  },
  {
    testID: "tab-review",
    label: "Review",
    url: "/review",
    screenText: "Nothing to review",
  },
  {
    testID: "tab-settings",
    label: "Settings",
    url: "/settings",
    screenText: "Display language",
  },
] as const;

function renderApp(initialUrl = "/") {
  return renderRouter(APP_DIR, { initialUrl });
}

function expectSelectedTab(label: string) {
  expect(
    screen.getByRole("tab", { name: label, selected: true }),
  ).toBeOnTheScreen();
  expect(screen.getAllByRole("tab", { selected: true })).toHaveLength(1);
}

beforeEach(async () => {
  mockedUseDueCount.mockReturnValue(0);
  await act(() => i18n.changeLanguage("en"));
});

test("opens on Lessons with its empty state and a disabled Import button", async () => {
  const app = await renderApp();

  expect(app).toHavePathname("/");
  expect(screen.getAllByRole("tab").map((tab) => tab.props.testID)).toEqual(
    TABS.map(({ testID }) => testID),
  );
  expectSelectedTab("Lessons");
  expect(screen.getByText("No lessons yet")).toBeOnTheScreen();
  expect(
    screen.getByText("Take a photo of a book page to make your first one."),
  ).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Import" })).toBeDisabled();
});

test.each(TABS)(
  "$testID selects its tab and shows its screen",
  async ({ testID, label, url, screenText }) => {
    await renderApp(url === "/" ? "/settings" : "/");

    await userEvent.press(screen.getByTestId(testID));

    expect(screen).toHavePathname(url);
    expectSelectedTab(label);
    expect(screen.getByRole("heading", { name: label })).toBeOnTheScreen();
    expect(screen.getByText(screenText)).toBeOnTheScreen();
    if (url === "/") {
      expect(screen.getByRole("button", { name: "Import" })).toBeOnTheScreen();
    } else {
      expect(
        screen.queryByRole("button", { name: "Import" }),
      ).not.toBeOnTheScreen();
    }
  },
);

test.each(TABS)("opens $url on its tab", async ({ label, url, screenText }) => {
  await renderApp(url);

  expect(screen).toHavePathname(url);
  expectSelectedTab(label);
  expect(screen.getByText(screenText)).toBeOnTheScreen();
});

test.each(["tab-words", "tab-review", "tab-settings"])(
  "goes back to Lessons from %s",
  async (testID) => {
    await renderApp();
    await userEvent.press(screen.getByTestId(testID));

    await act(async () => router.back());

    expect(screen).toHavePathname("/");
    expectSelectedTab("Lessons");
  },
);

test("goes back to Lessons after opening a link to another tab", async () => {
  await renderApp("/words");

  await act(async () => router.back());

  expect(screen).toHavePathname("/");
  expectSelectedTab("Lessons");
});

test("Android back closes the open select, then shows Lessons, then leaves the app", async () => {
  const exitApp = jest
    .spyOn(BackHandler, "exitApp")
    .mockImplementation(() => {});
  const measure = jest
    .spyOn(View.prototype as { measure: MeasureFn }, "measure")
    .mockImplementation((callback) => callback(0, 0, 120, 52, 16, 120));
  const pressBack = () =>
    act(async () => {
      DeviceEventEmitter.emit("hardwareBackPress");
    });

  await renderApp();
  await userEvent.press(screen.getByTestId("tab-settings"));
  await userEvent.press(screen.getByLabelText("Theme"));
  expect(screen.getByText("Light")).toBeOnTheScreen();

  await pressBack();

  expect(screen.queryByText("Light")).not.toBeOnTheScreen();
  expect(screen).toHavePathname("/settings");
  expectSelectedTab("Settings");
  expect(exitApp).not.toHaveBeenCalled();

  await pressBack();

  expect(screen).toHavePathname("/");
  expectSelectedTab("Lessons");
  expect(exitApp).not.toHaveBeenCalled();

  await pressBack();

  expect(exitApp).toHaveBeenCalledTimes(1);
  exitApp.mockRestore();
  measure.mockRestore();
});

test("shows the tabs, headers and empty states in Vietnamese", async () => {
  await renderApp();

  await act(() => i18n.changeLanguage("vi"));

  for (const label of ["Bài học", "Từ vựng", "Ôn tập", "Cài đặt"]) {
    expect(screen.getByRole("tab", { name: label })).toBeOnTheScreen();
  }
  expect(screen.getByRole("heading", { name: "Bài học" })).toBeOnTheScreen();
  expect(screen.getByText("Chưa có bài học nào")).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Thêm bài" })).toBeDisabled();

  await userEvent.press(screen.getByTestId("tab-review"));

  expect(screen.getByRole("heading", { name: "Ôn tập" })).toBeOnTheScreen();
  expect(screen.getByText("Chưa có từ cần ôn")).toBeOnTheScreen();

  await act(() => i18n.changeLanguage("en"));

  expect(screen.getByRole("tab", { name: "Lessons" })).toBeOnTheScreen();
  expect(screen.getByRole("heading", { name: "Review" })).toBeOnTheScreen();
  expect(screen.getByText("Nothing to review")).toBeOnTheScreen();
});

describe("Review due badge", () => {
  test("is hidden when nothing is due", async () => {
    await renderApp();

    const review = screen.getByTestId("tab-review");
    expect(review).toHaveAccessibleName("Review");
    expect(within(review).queryByText(/\d/)).not.toBeOnTheScreen();
  });

  test.each([
    [3, "3"],
    [120, "99+"],
  ])("shows %i due as %s", async (count, badge) => {
    mockedUseDueCount.mockReturnValue(count);

    await renderApp();

    const review = screen.getByTestId("tab-review");
    expect(review).toHaveAccessibleName(`Review, ${count} due`);
    expect(within(review).getByText(badge)).toBeOnTheScreen();
  });
});
