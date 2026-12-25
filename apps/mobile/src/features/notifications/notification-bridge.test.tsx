import type { ChatMessage, GameState, SocialWsEvent } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { AppState } from "react-native";

import i18n from "@/lib/i18n";
import { TEST_RECORD, toTestMary } from "@/lib/mary/test-mary";
import { useNotificationSettings } from "@/lib/notifications/notification-store";
import { useOpenRoomId } from "@/lib/notifications/open-room";
import { showSystemNotification } from "@/lib/notifications/system-notifications";

import { NotificationBridge } from "./notification-bridge";

// The real one needs its native side.
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: () => true,
}));
// Jest cannot load the icons, they only come as ES modules.
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
jest.mock("@/lib/auth", () => ({
  useAuthUser: () => ({ id: "1" }),
  useCanEnterApp: () => true,
}));
jest.mock("@/lib/notifications/open-room", () => ({
  getOpenRoomId: jest.fn(() => null),
  useOpenRoomId: jest.fn(() => null),
}));
jest.mock("@/lib/notifications/push-token");
jest.mock("@/lib/notifications/system-notifications", () => ({
  getPermission: () => Promise.resolve("undetermined"),
  onNotificationOpened: () => () => undefined,
  showSystemNotification: jest.fn(),
}));
const mockListeners = new Set<(event: SocialWsEvent) => void>();
jest.mock("@/lib/social/social-ws", () => ({
  subscribeSocialEvents: (listener: (event: SocialWsEvent) => void) => {
    mockListeners.add(listener);
    return () => mockListeners.delete(listener);
  },
}));

function toMessage(changes: Partial<ChatMessage>): SocialWsEvent {
  const message: ChatMessage = {
    id: 5,
    roomId: "room",
    senderId: 2,
    senderName: "Yuki",
    kind: "text",
    content: "こんばんは",
    mediaId: null,
    voice: null,
    correction: null,
    replyToMessageId: null,
    reactions: [],
    createdAt: "2026-12-26T09:00:00",
    ...changes,
  };
  return { type: "message", roomId: message.roomId, message };
}

function receive(event: SocialWsEvent) {
  return act(async () => {
    for (const listener of mockListeners) listener(event);
    await Promise.resolve();
  });
}

const getBanner = () => screen.queryByTestId("notification-banner");

beforeEach(async () => {
  jest.clearAllMocks();
  AppState.currentState = "active";
  jest.mocked(useOpenRoomId).mockReturnValue(null);
  useNotificationSettings.setState({ isEnabled: true });
  await i18n.changeLanguage("en");
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <NotificationBridge />
    </QueryClientProvider>,
  );
});

it("shows a message from another chat and opens it", async () => {
  await receive(toMessage({}));
  expect(screen.getByText("Yuki")).toBeTruthy();
  expect(screen.getByText("こんばんは")).toBeTruthy();

  await fireEvent.press(getBanner()!);
  expect(router.push).toHaveBeenCalledWith({
    pathname: "/chat/[roomId]",
    params: { roomId: "room" },
  });
  expect(getBanner()).toBeNull();
});

it("hands it to the phone while the app is not on screen", async () => {
  AppState.currentState = "background";
  await receive(toMessage({}));
  expect(getBanner()).toBeNull();
  expect(showSystemNotification).toHaveBeenCalledWith({
    title: "Yuki",
    body: "こんばんは",
    roomId: "room",
  });
});

it("names a voice message", async () => {
  await receive(
    toMessage({
      kind: "voice",
      content: "",
      voice: { durationMs: 2_000, levels: [1] },
    }),
  );
  expect(screen.getByText("Voice message")).toBeTruthy();
});

it("stays quiet about messages of one's own", async () => {
  await receive(toMessage({ senderId: 1 }));
  expect(getBanner()).toBeNull();
});

it("stays quiet when notifications are off", async () => {
  await act(() => useNotificationSettings.setState({ isEnabled: false }));
  await receive(toMessage({}));
  expect(getBanner()).toBeNull();
});

it("tells about a challenge, but not about the moves that follow", async () => {
  const game: GameState = {
    id: "game",
    roomId: "room",
    kind: "hunt",
    revision: 1,
    status: "playing",
    invitedById: 2,
    players: [
      { id: 1, level: "N5", score: 0, lives: 0, hints: 0 },
      { id: 2, level: "N5", score: 0, lives: 0, hints: 0 },
    ],
    endsInMs: null,
    turnMs: null,
    winnerId: null,
    endReason: null,
    shiritori: null,
    hunt: null,
  };
  await receive({ type: "game", roomId: "room", game });
  expect(getBanner()).toBeNull();

  await receive({
    type: "game",
    roomId: "room",
    game: { ...game, status: "invited" },
  });
  expect(screen.getByText("Challenges you to an object hunt")).toBeTruthy();
});

it("tells about a turn in the slow pace once, and opens the game", async () => {
  const game = toTestMary({
    id: "slow-game",
    pace: "slow",
    round: 2,
    me: { hand: ["airport"], calls: [TEST_RECORD] },
  });
  await receive({ type: "mary", roomId: "room", game });
  expect(
    screen.getByText("You were right! Now it is your turn to call"),
  ).toBeTruthy();
  await fireEvent.press(getBanner()!);
  expect(router.push).toHaveBeenCalledWith({
    pathname: "/mary/[roomId]",
    params: { roomId: "room" },
  });
  await receive({
    type: "mary",
    roomId: "room",
    game: { ...game, revision: 2 },
  });
  expect(getBanner()).toBeNull();
});

it("leaves a call to the call screen, unless the app is away", async () => {
  const call = {
    candidateIds: ["airport" as const],
    isRecording: false,
    listensLeft: 3,
  };
  const ringing = (id: string) =>
    toTestMary({ id, phase: "answering", me: { call } });
  await receive({ type: "mary", roomId: "room", game: ringing("one") });
  expect(getBanner()).toBeNull();
  expect(showSystemNotification).not.toHaveBeenCalled();

  AppState.currentState = "background";
  await receive({ type: "mary", roomId: "room", game: ringing("two") });
  expect(showSystemNotification).toHaveBeenCalledWith(
    expect.objectContaining({ title: "メリー", mary: "call", roomId: "room" }),
  );
});
