import type { ChatMessage } from "@ie307/contracts";

/** Messages this close together read as one turn. */
const SAME_TURN_MS = 5 * 60 * 1000;

export type MessageStatus = "sending" | "failed" | "sent" | "seen";

export type TimelineMessage = ChatMessage & {
  key: string;
  /** Only on the learner's own messages that still need one. */
  status: MessageStatus | null;
  /** The recording or photo on this device, while it is on its way. */
  localUri?: string;
};

export type TimelineItem = {
  message: TimelineMessage;
  /** Set on the first message of a day. */
  dayStart: string | null;
  isTurnStart: boolean;
  isTurnEnd: boolean;
};

function isSameDay(a: ChatMessage, b: ChatMessage) {
  return (
    new Date(a.createdAt).toDateString() ===
    new Date(b.createdAt).toDateString()
  );
}

function isSameTurn(a: ChatMessage, b: ChatMessage) {
  return (
    a.senderId === b.senderId &&
    isSameDay(a, b) &&
    Date.parse(b.createdAt) - Date.parse(a.createdAt) < SAME_TURN_MS
  );
}

/** Adds what the messages around each one decide: its day, corners and time. */
export function buildTimeline(messages: TimelineMessage[]): TimelineItem[] {
  return messages.map((message, index) => {
    const previous = messages.at(index - 1);
    const next = messages.at(index + 1);
    const isFirst = index === 0 || previous === undefined;
    return {
      message,
      dayStart:
        isFirst || !isSameDay(previous, message) ? message.createdAt : null,
      isTurnStart: isFirst || !isSameTurn(previous, message),
      isTurnEnd: next === undefined || !isSameTurn(message, next),
    };
  });
}

/** Sent and seen are only shown once, below the newest message they fit. */
export function addStatuses(
  messages: ChatMessage[],
  myUserId: number,
  partnerReadMessageId: number | null,
): TimelineMessage[] {
  const lastMineId = messages.findLast(
    (message) => message.senderId === myUserId,
  )?.id;
  const isLastMineNewest = messages.at(-1)?.id === lastMineId;
  return messages.map((message) => ({
    ...message,
    key: String(message.id),
    status:
      message.id === lastMineId && isLastMineNewest
        ? (partnerReadMessageId ?? 0) >= message.id
          ? "seen"
          : "sent"
        : null,
  }));
}
