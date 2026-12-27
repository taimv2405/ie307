import type {
  ChatMessage,
  ChatPartner,
  GameState,
  NotificationKind,
  SocialWsEvent,
} from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { AppState } from "react-native";

import i18n from "@/lib/i18n";
import { useNotificationSettings } from "@/lib/notifications/notification-store";
import {
  isMatchScreenOpen,
  useOpenRoomId,
} from "@/lib/notifications/open-room";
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
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), dismissTo: jest.fn() },
}));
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
  isMatchScreenOpen: jest.fn(() => false),
  useOpenRoomId: jest.fn(() => null),
}));
jest.mock("@/lib/notifications/push-token");
jest.mock("@/lib/notifications/system-notifications", () => ({
  getPermission: () => Promise.resolve("undetermined"),
  onNotificationOpened: () => () => undefined,
  scheduleReminders: () => Promise.resolve(),
  showSystemNotification: jest.fn(),
}));
const mockListeners = new Set<(event: SocialWsEvent) => void>();
jest.mock("@/lib/social/social-ws", () => ({
  subscribeSocialEvents: (listener: (event: SocialWsEvent) => void) => {
    mockListeners.add(listener);
    return () => mockListeners.delete(listener);
  },
}));

const partner: ChatPartner = {
  id: 2,
  name: "Yuki",
  avatarUrl: null,
  look: null,
  level: "N3",
  isOnline: true,
  city: null,
  isAi: false,
};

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
    image: null,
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

// Cached data has a timer that would keep Jest running for minutes.
const queryClient = new QueryClient({
  defaultOptions: { queries: { gcTime: Infinity } },
});

const getBanner = () => screen.queryByTestId("notification-banner");

beforeEach(async () => {
  jest.clearAllMocks();
  AppState.currentState = "active";
  jest.mocked(useOpenRoomId).mockReturnValue(null);
  useNotificationSettings.setState({ isEnabled: true, muted: [] });
  await i18n.changeLanguage("en");
  await render(
    <QueryClientProvider client={queryClient}>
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
    target: { roomId: "room" },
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

it("stays quiet only about what the learner turned off", async () => {
  const mute = (kind: NotificationKind, isMuted: boolean) =>
    act(() =>
      useNotificationSettings.getState().actions.setMuted(kind, isMuted),
    );
  await mute("messages", true);
  await receive(toMessage({}));
  expect(getBanner()).toBeNull();

  await mute("games", true);
  await mute("messages", false);
  expect(useNotificationSettings.getState().muted).toEqual(["games"]);
  await receive(toMessage({}));
  expect(getBanner()).toBeTruthy();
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
    stones: null,
    karuta: null,
    rally: null,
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

it("tells about a friend request and opens the chats, where it waits", async () => {
  await receive({ type: "friend", partner, friendship: "none" });
  expect(getBanner()).toBeNull();

  await receive({ type: "friend", partner, friendship: "received" });
  expect(screen.getByText("Wants to be your friend")).toBeTruthy();
  await fireEvent.press(getBanner()!);
  expect(router.push).toHaveBeenCalledWith("/chats");
});

it("tells about being overtaken and goes back to the map", async () => {
  await receive({
    type: "overtaken",
    partner,
    spot: { floor: "fuji", points: 30 },
    isNextFloor: false,
    knowsFloor: true,
  });
  await fireEvent.press(getBanner()!);
  // "/" would lead to the sign-in screen, which is closed.
  expect(router.dismissTo).toHaveBeenCalledWith("/(tabs)");
  expect(router.push).not.toHaveBeenCalled();
});

describe("a match that was found", () => {
  const event: SocialWsEvent = {
    type: "matched",
    room: {
      id: "new",
      level: "N5",
      topicPromptJp: "何",
      topicPromptVi: "Gì",
      topicPromptEn: "What",
      partner,
      lastMessage: null,
      unreadCount: 0,
      partnerReadMessageId: null,
      streak: {
        days: 0,
        lastDay: null,
        myDay: null,
        partnerDay: null,
      },
      status: "active",
      updatedAt: "2026-12-27T09:00:00",
    },
  };

  it("is told on other screens, and leads to the chat", async () => {
    await receive(event);
    expect(screen.getByText("You’re matched. Say hello!")).toBeTruthy();
    await fireEvent.press(getBanner()!);
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/chat/[roomId]",
      params: { roomId: "new" },
    });
  });

  it("is left to the Match screen while that is open", async () => {
    jest.mocked(isMatchScreenOpen).mockReturnValueOnce(true);
    await receive(event);
    expect(getBanner()).toBeNull();
  });
});
