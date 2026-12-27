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

// Rows are only drawn again when they get another object, so a message that
// looks the same as before keeps the one it had.
const knownMessages = new WeakMap<ChatMessage, TimelineMessage>();
const knownItems = new WeakMap<TimelineMessage, TimelineItem>();

function toTimelineMessage(
  message: ChatMessage,
  status: MessageStatus | null,
  localUri: string | undefined,
): TimelineMessage {
  const known = knownMessages.get(message);
  if (known?.status === status && known.localUri === localUri) return known;
  const next = { ...message, key: String(message.id), status, localUri };
  knownMessages.set(message, next);
  return next;
}

function toTimelineItem(next: TimelineItem): TimelineItem {
  const known = knownItems.get(next.message);
  if (
    known?.dayStart === next.dayStart &&
    known.isTurnStart === next.isTurnStart &&
    known.isTurnEnd === next.isTurnEnd
  ) {
    return known;
  }
  knownItems.set(next.message, next);
  return next;
}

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
    return toTimelineItem({
      message,
      dayStart:
        isFirst || !isSameDay(previous, message) ? message.createdAt : null,
      isTurnStart: isFirst || !isSameTurn(previous, message),
      isTurnEnd: next === undefined || !isSameTurn(message, next),
    });
  });
}

type StatusOptions = {
  myUserId: number;
  partnerReadMessageId: number | null;
  /** Newer messages are still on their way, and show how that goes instead. */
  isSending?: boolean;
  /** Files of messages that this device has just sent. */
  localUris?: ReadonlyMap<number, string>;
};

/** Sent and seen are only shown once, below the newest message they fit. */
export function addStatuses(
  messages: ChatMessage[],
  {
    myUserId,
    partnerReadMessageId,
    isSending = false,
    localUris,
  }: StatusOptions,
): TimelineMessage[] {
  const newest = messages.at(-1);
  const markedId =
    !isSending && newest?.senderId === myUserId ? newest.id : null;
  const mark = (partnerReadMessageId ?? 0) >= (markedId ?? 0) ? "seen" : "sent";
  return messages.map((message) =>
    toTimelineMessage(
      message,
      message.id === markedId ? mark : null,
      localUris?.get(message.id),
    ),
  );
}
