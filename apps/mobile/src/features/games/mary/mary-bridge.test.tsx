import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router, usePathname } from "expo-router";
import { AppState, Vibration } from "react-native";

import i18n from "@/lib/i18n";
import { fetchMaryGames } from "@/lib/mary/mary-api";
import { putMary, useMaryGames } from "@/lib/mary/mary-games";
import { useMarySettings } from "@/lib/mary/mary-settings";
import { playEffect } from "@/lib/mary/mary-sounds";
import { useMaryCalls } from "@/lib/mary/mary-stage";
import { toTestMary } from "@/lib/mary/test-mary";
import { showSystemNotification } from "@/lib/notifications/system-notifications";
import { useIsMicrophoneUsed } from "@/lib/voice/microphone";

import { MaryBridge } from "./mary-bridge";

jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: () => true,
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-status-bar", () => ({ StatusBar: () => null }));
jest.mock("expo-navigation-bar", () => ({ NavigationBar: () => null }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn() },
  usePathname: jest.fn(() => "/study"),
}));
jest.mock("@/lib/auth", () => ({
  useAuthUser: () => ({ id: "1" }),
  useCanEnterApp: () => true,
}));
jest.mock("@/lib/mary/mary-api");
jest.mock("@/lib/mary/mary-sounds", () => ({
  playEffect: jest.fn(() => jest.fn()),
}));
jest.mock("@/lib/notifications/system-notifications", () => ({
  showSystemNotification: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/lib/voice/microphone", () => ({
  useIsMicrophoneUsed: jest.fn(() => false),
}));

const ringing = (pace: "live" | "slow" = "live") =>
  toTestMary({
    pace,
    phase: "answering",
    me: {
      call: {
        candidateIds: ["airport", "station", "zoo"],
        isRecording: false,
        listensLeft: 3,
      },
    },
  });
let appStateListeners: ((state: string) => void)[] = [];

async function show() {
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <MaryBridge />
    </QueryClientProvider>,
  );
  await act(() => Promise.resolve());
}

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 26, 15) });
  jest.clearAllMocks();
  appStateListeners = [];
  AppState.currentState = "active";
  jest
    .spyOn(AppState, "addEventListener")
    .mockImplementation((_name, listener) => {
      appStateListeners.push(listener as (state: string) => void);
      return { remove: jest.fn() } as never;
    });
  jest.spyOn(Vibration, "vibrate").mockImplementation(() => undefined);
  jest.spyOn(Vibration, "cancel").mockImplementation(() => undefined);
  jest.mocked(fetchMaryGames).mockResolvedValue({ games: [] });
  useMaryGames.setState({ entries: {} });
  useMaryCalls.setState({ pickedUp: new Set(), putOff: new Set() });
  useMarySettings.getState().actions.setQuietHours(true);
  await i18n.changeLanguage("en");
});
afterEach(() => jest.useRealTimers());

it("rings over any screen and opens the game when answered", async () => {
  await show();
  expect(screen.queryByTestId("mary-incoming")).toBeNull();
  await act(() => putMary(ringing()));
  expect(screen.getByText("メリー")).toBeTruthy();
  expect(playEffect).toHaveBeenCalledWith("ring", { isLoop: true });
  expect(Vibration.vibrate).toHaveBeenCalled();

  await fireEvent.press(screen.getByTestId("mary-answer"));
  expect(router.push).toHaveBeenCalledWith({
    pathname: "/mary/[roomId]",
    params: { roomId: "room" },
  });
  expect(screen.queryByTestId("mary-incoming")).toBeNull();
});

it("finds a call that came while the app was closed", async () => {
  jest.mocked(fetchMaryGames).mockResolvedValue({ games: [ringing()] });
  await show();
  await act(() => jest.advanceTimersByTimeAsync(50));
  expect(screen.getByTestId("mary-incoming")).toBeTruthy();
});

it("does not open the screen twice", async () => {
  jest.mocked(usePathname).mockReturnValueOnce("/mary/room");
  jest.mocked(usePathname).mockReturnValue("/mary/room");
  await show();
  await act(() => putMary(ringing()));
  await fireEvent.press(screen.getByTestId("mary-answer"));
  expect(router.push).not.toHaveBeenCalled();
  jest.mocked(usePathname).mockReturnValue("/study");
});

it("can be put off", async () => {
  await show();
  await act(() => putMary(ringing()));
  await fireEvent.press(screen.getByTestId("mary-later"));
  expect(screen.queryByTestId("mary-incoming")).toBeNull();
  await act(() => putMary({ ...ringing(), revision: 2 }));
  expect(screen.queryByTestId("mary-incoming")).toBeNull();
});

it("waits while something is being recorded", async () => {
  jest.mocked(useIsMicrophoneUsed).mockReturnValue(true);
  await show();
  await act(() => putMary(ringing()));
  expect(screen.queryByTestId("mary-incoming")).toBeNull();
  jest.mocked(useIsMicrophoneUsed).mockReturnValue(false);
  await act(() => putMary({ ...ringing(), revision: 2 }));
  expect(screen.getByTestId("mary-incoming")).toBeTruthy();
});

it("lets another game ring only after the open call is answered", async () => {
  jest.mocked(usePathname).mockReturnValue("/mary/room");
  await show();
  await act(() => putMary(ringing()));
  await fireEvent.press(screen.getByTestId("mary-answer"));
  await act(() => putMary({ ...ringing(), id: "other", roomId: "other" }));
  expect(screen.queryByTestId("mary-incoming")).toBeNull();
  await act(() => putMary({ ...ringing(), revision: 2, phase: "result" }));
  expect(screen.getByTestId("mary-incoming")).toBeTruthy();
  jest.mocked(usePathname).mockReturnValue("/study");
});

it("makes no noise in the quiet hours of the slow pace", async () => {
  jest.setSystemTime(new Date(2026, 11, 26, 23, 30));
  await show();
  await act(() => putMary(ringing("slow")));
  expect(screen.getByTestId("mary-incoming")).toBeTruthy();
  expect(playEffect).not.toHaveBeenCalled();
  expect(Vibration.vibrate).not.toHaveBeenCalled();
});

it("becomes a notification when the app goes to the background", async () => {
  await show();
  await act(() => putMary(ringing()));
  await act(() => appStateListeners.forEach((tell) => tell("background")));
  expect(Vibration.cancel).toHaveBeenCalled();
  expect(showSystemNotification).toHaveBeenCalledWith({
    title: "メリー",
    body: "Is calling you…",
    roomId: "room",
    mary: "call",
    isSilent: false,
  });
});
