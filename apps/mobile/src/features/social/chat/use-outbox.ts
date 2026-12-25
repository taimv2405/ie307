import type {
  ChatMessage,
  ChatRoomDetailResponse,
  SendChatMessageRequest,
} from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { sendChatMessage } from "@/lib/social/social-api";

import type { TimelineMessage } from "./build-timeline";

type Outgoing = {
  key: string;
  body: SendChatMessageRequest;
  createdAt: string;
  /** The newest message at the time, to recognise this one when it arrives. */
  afterId: number;
  failed: boolean;
};

let nextKey = 0;

/** Shows messages at once and keeps the ones that could not be sent. */
export function useOutbox(
  roomId: string,
  messages: ChatMessage[],
  myUserId: number,
) {
  const queryClient = useQueryClient();
  const [outgoing, setOutgoing] = useState<Outgoing[]>([]);
  // One at a time, so quick messages arrive in the order they were written.
  const queueRef = useRef(Promise.resolve());

  async function deliver({ key, body }: Outgoing) {
    try {
      const saved = await sendChatMessage(roomId, body);
      queryClient.setQueryData<ChatRoomDetailResponse>(
        ["socialRoom", roomId],
        (previous) =>
          previous && !previous.messages.some(({ id }) => id === saved.id)
            ? { ...previous, messages: [...previous.messages, saved] }
            : previous,
      );
      setOutgoing((items) => items.filter((item) => item.key !== key));
      void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
    } catch {
      setOutgoing((items) =>
        items.map((item) =>
          item.key === key ? { ...item, failed: true } : item,
        ),
      );
    }
  }

  function enqueue(item: Outgoing) {
    queueRef.current = queueRef.current.then(() => deliver(item));
  }

  function send(body: SendChatMessageRequest) {
    nextKey += 1;
    const item: Outgoing = {
      key: `outgoing-${nextKey}`,
      body,
      createdAt: new Date().toISOString(),
      afterId: messages.at(-1)?.id ?? 0,
      failed: false,
    };
    setOutgoing((items) => [...items, item]);
    enqueue(item);
  }

  function retry(key: string) {
    const item = outgoing.find((candidate) => candidate.key === key);
    if (!item?.failed) {
      return;
    }
    setOutgoing((items) =>
      items.map((other) =>
        other.key === key ? { ...other, failed: false } : other,
      ),
    );
    enqueue(item);
  }

  // The socket often delivers a message before its own request has finished.
  const pending = outgoing.filter(
    ({ body, afterId }) =>
      !messages.some(
        (message) =>
          message.id > afterId &&
          message.senderId === myUserId &&
          message.kind === (body.kind ?? "text") &&
          message.content === body.content &&
          message.mediaId === (body.mediaId ?? null),
      ),
  );

  return {
    send,
    retry,
    pending: pending.map(
      ({ key, body, createdAt, failed }, index): TimelineMessage => ({
        key,
        // Below zero, so it can never be taken for a saved message.
        id: -1 - index,
        roomId,
        senderId: myUserId,
        senderName: "",
        kind: body.kind ?? "text",
        content: body.content,
        mediaId: body.mediaId ?? null,
        correction: body.correction ?? null,
        replyToMessageId: body.replyToMessageId ?? null,
        reactions: [],
        createdAt,
        status: failed ? "failed" : "sending",
      }),
    ),
  };
}
