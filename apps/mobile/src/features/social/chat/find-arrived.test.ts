import type { ChatMessage } from "@ie307/contracts";

import { findArrived } from "./find-arrived";
import type { Outgoing } from "./use-outbox";

const ME = 1;

function message(id: number, changes: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id,
    roomId: "room",
    senderId: ME,
    senderName: "Me",
    kind: "image",
    content: "📷",
    mediaId: null,
    voice: null,
    image: { width: 4, height: 3 },
    correction: null,
    replyToMessageId: null,
    reactions: [],
    createdAt: "2026-12-26T03:00:00.000Z",
    ...changes,
  };
}

function photo(key: string, changes: Partial<Outgoing> = {}): Outgoing {
  return {
    key,
    body: { content: "📷" },
    voice: null,
    photo: { uri: key, width: 4, height: 3, replyToMessageId: null },
    createdAt: "2026-12-26T03:00:00.000Z",
    afterId: 10,
    failed: false,
    ...changes,
  };
}

function arrivedIds(outgoing: Outgoing[], messages: ChatMessage[]) {
  return Object.fromEntries(
    [...findArrived(outgoing, messages, ME)].map(([key, { id }]) => [key, id]),
  );
}

describe("findArrived", () => {
  it("gives each of several photos its own message", () => {
    const waiting = [photo("a"), photo("b"), photo("c")];
    expect(arrivedIds(waiting, [message(9), message(11)])).toEqual({ a: 11 });
    expect(arrivedIds(waiting, [message(11), message(12)])).toEqual({
      a: 11,
      b: 12,
    });
  });

  it("does not take a photo of the partner or a text for it", () => {
    const messages = [
      message(11, { senderId: 2 }),
      message(12, { kind: "text", content: "📷", image: null }),
    ];
    expect(arrivedIds([photo("a")], messages)).toEqual({});
  });

  it("keeps a failed photo waiting while the next one arrives", () => {
    const waiting = [photo("a", { failed: true }), photo("b")];
    expect(arrivedIds(waiting, [message(11)])).toEqual({ b: 11 });
  });
});
