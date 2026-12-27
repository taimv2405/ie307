import type { ChatMessage } from "@ie307/contracts";

import { addStatuses, buildTimeline } from "./build-timeline";

const ME = 1;
const PARTNER = 2;

function toMessage(
  id: number,
  senderId: number,
  createdAt: string,
): ChatMessage {
  return {
    id,
    roomId: "room",
    senderId,
    senderName: "Aoi",
    kind: "text",
    content: "はい",
    mediaId: null,
    voice: null,
    image: null,
    correction: null,
    replyToMessageId: null,
    reactions: [],
    createdAt,
  };
}

const messages = [
  toMessage(1, PARTNER, "2026-12-24T09:00:00"),
  toMessage(2, PARTNER, "2026-12-24T09:01:00"),
  toMessage(3, PARTNER, "2026-12-24T09:30:00"),
  toMessage(4, ME, "2026-12-24T09:30:30"),
  toMessage(5, ME, "2026-12-25T00:01:00"),
];

describe("buildTimeline", () => {
  const items = buildTimeline(
    addStatuses(messages, { myUserId: ME, partnerReadMessageId: null }),
  );

  it("starts a day once", () => {
    expect(items.map(({ dayStart }) => dayStart !== null)).toEqual([
      true,
      false,
      false,
      false,
      true,
    ]);
  });

  it("ends a turn when the sender, the day or the moment changes", () => {
    expect(items.map(({ isTurnStart }) => isTurnStart)).toEqual([
      true,
      false,
      true,
      true,
      true,
    ]);
    expect(items.map(({ isTurnEnd }) => isTurnEnd)).toEqual([
      false,
      true,
      true,
      true,
      true,
    ]);
  });
});

describe("addStatuses", () => {
  function getStatuses(list: ChatMessage[], readId: number | null) {
    return addStatuses(list, {
      myUserId: ME,
      partnerReadMessageId: readId,
    }).map(({ status }) => status);
  }

  it("marks only the newest message, as sent or seen", () => {
    expect(getStatuses(messages, 4)).toEqual([null, null, null, null, "sent"]);
    expect(getStatuses(messages, 5)).toEqual([null, null, null, null, "seen"]);
  });

  it("needs no mark once the partner has answered", () => {
    const answered = [
      ...messages,
      toMessage(6, PARTNER, "2026-12-25T00:02:00"),
    ];
    expect(getStatuses(answered, 6).every((status) => status === null)).toBe(
      true,
    );
  });

  it("leaves the marks to messages that are on their way", () => {
    const [marked] = addStatuses(messages.slice(-1), {
      myUserId: ME,
      partnerReadMessageId: 5,
      isSending: true,
    });
    expect(marked.status).toBeNull();
  });
});

it("keeps the rows that look the same when a message arrives", () => {
  const options = { myUserId: ME, partnerReadMessageId: null };
  const before = buildTimeline(addStatuses(messages, options));
  const answer = toMessage(6, PARTNER, "2026-12-25T00:02:00");
  const after = buildTimeline(addStatuses([...messages, answer], options));

  expect(after.slice(0, 4).every((item, at) => item === before[at])).toBe(true);
  // Loses its mark.
  expect(after[4]).not.toBe(before[4]);
});
