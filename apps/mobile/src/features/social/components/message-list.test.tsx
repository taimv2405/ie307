import type { ChatMessage, ChatRoomSummary } from "@ie307/contracts";
import { act, render, screen } from "@testing-library/react-native";

import { previewMessage } from "@/lib/social/preview-message";

import { MessageList } from "./message-list";
import type { MessageHandlers } from "./message-row";
import { addStatuses, buildTimeline } from "../chat/build-timeline";

// These need their native side, or the server.
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  interpolate: () => 0,
  useAnimatedStyle: () => ({}),
  useReducedMotion: () => true,
  useSharedValue: (value: unknown) => ({ get: () => value, set: () => {} }),
  cubicBezier: () => "ease",
  linear: () => "linear",
}));
jest.mock("react-native-gesture-handler", () => ({
  GestureDetector: ({ children }: { children: unknown }) => children,
  usePanGesture: () => ({}),
}));
jest.mock("react-native-worklets", () => ({ scheduleOnRN: () => {} }));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("./chat-intro", () => ({ ChatIntro: () => null }));
jest.mock("./message-media", () => ({}));
jest.mock("./typing-dots", () => ({ TypingDots: () => null }));
jest.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
jest.mock("../photos/photo-picture", () => ({}));
jest.mock("../voice/voice-bubble", () => ({}));
jest.mock("../streak/streak-celebration", () => ({
  StreakCelebration: () => null,
}));
jest.mock("@/lib/voice/voice-player", () => ({}));
jest.mock("@/lib/social/social-api", () => ({}));
jest.mock("@/lib/social/preview-message", () => ({
  previewMessage: jest.fn(({ content }: { content: string }) => content),
}));

const ME = 1;
const PARTNER = 2;

const room = {
  id: "room",
  status: "active",
  partner: { id: PARTNER, name: "Aoi", avatarUrl: null, look: null },
} as ChatRoomSummary;

const handlers: MessageHandlers = {
  onReply: () => {},
  onOpenActions: () => {},
  onOpenPhoto: () => {},
  onLookUp: () => {},
  onToggleReaction: () => {},
  onOpenProfile: () => {},
};
const retry = () => {};

function toMessage(id: number, senderId = PARTNER): ChatMessage {
  return {
    id,
    roomId: "room",
    senderId,
    senderName: "Aoi",
    kind: "text",
    content: `Message ${id}`,
    mediaId: null,
    voice: null,
    image: null,
    correction: null,
    replyToMessageId: null,
    reactions: [],
    createdAt: new Date(Date.UTC(2026, 11, 27, 3, id)).toISOString(),
  };
}

function list(messages: ChatMessage[]) {
  return (
    <MessageList
      timeline={buildTimeline(
        addStatuses(messages, { myUserId: ME, partnerReadMessageId: null }),
      )}
      messages={messages}
      room={room}
      myUserId={ME}
      isTyping={false}
      sentKey={null}
      handlers={handlers}
      onRetry={retry}
    />
  );
}

const messages = Array.from({ length: 60 }, (_, index) => toMessage(index + 1));

beforeEach(() => jest.mocked(previewMessage).mockClear());

it("opens at the newest message without drawing the old ones", async () => {
  await render(list(messages));
  expect(screen.getByText("Message 60")).toBeOnTheScreen();
  expect(screen.queryByText("Message 1")).toBeNull();
});

it("draws only what changed when a message arrives", async () => {
  await render(list(messages));
  jest.mocked(previewMessage).mockClear();

  await screen.rerender(list([...messages, toMessage(61, ME)]));
  await act(async () => {});

  expect(screen.getByText("Message 61")).toBeOnTheScreen();
  const drawn = jest
    .mocked(previewMessage)
    .mock.calls.map(([{ content }]) => content);
  expect(drawn).toContain("Message 61");
  expect(drawn).not.toContain("Message 55");
});
