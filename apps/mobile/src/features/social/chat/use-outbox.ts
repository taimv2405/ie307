import type {
  ChatMessage,
  ChatRoomDetailResponse,
  SendChatMessageRequest,
} from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import {
  type OutgoingPhoto,
  type OutgoingVoice,
  sendChatMessage,
  sendPhotoMessage,
  sendVoiceMessage,
} from "@/lib/social/social-api";

import type { TimelineMessage } from "./build-timeline";
import { findArrived } from "./find-arrived";
import { getPhotoKey } from "../photos/use-photo";

export type Outgoing = {
  key: string;
  body: SendChatMessageRequest;
  voice: OutgoingVoice | null;
  photo: OutgoingPhoto | null;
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

  async function deliver({ key, body, voice, photo }: Outgoing) {
    try {
      const saved = photo
        ? await sendPhotoMessage(roomId, photo)
        : voice
          ? await sendVoiceMessage(roomId, voice)
          : await sendChatMessage(roomId, body);
      if (photo) {
        // No need to download what this device has just sent.
        queryClient.setQueryData(getPhotoKey(saved.id), photo.uri);
      }
      queryClient.setQueryData<ChatRoomDetailResponse>(
        ["socialRoom", roomId],
        (previous) =>
          previous && !previous.messages.some(({ id }) => id === saved.id)
            ? { ...previous, messages: [...previous.messages, saved] }
            : previous,
      );
      setOutgoing((items) =>
        items
          .filter((item) => item.key !== key)
          // Whatever is sent later cannot be this message.
          .map((item) => ({
            ...item,
            afterId: Math.max(item.afterId, saved.id),
          })),
      );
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

  function add(
    body: SendChatMessageRequest,
    { voice = null, photo = null }: Partial<Pick<Outgoing, "voice" | "photo">>,
  ) {
    nextKey += 1;
    const item: Outgoing = {
      key: `outgoing-${nextKey}`,
      body,
      voice,
      photo,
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

  const arrived = findArrived(outgoing, messages, myUserId);
  const localUris = new Map<number, string>();
  for (const { key, voice, photo } of outgoing) {
    const message = arrived.get(key);
    const uri = (voice ?? photo)?.uri;
    if (message && uri) localUris.set(message.id, uri);
  }

  return {
    send: (body: SendChatMessageRequest) => add(body, {}),
    sendVoice: (voice: OutgoingVoice) =>
      add(
        {
          content: "🎤",
          replyToMessageId: voice.replyToMessageId ?? undefined,
        },
        { voice },
      ),
    sendPhoto: (photo: OutgoingPhoto) =>
      add(
        {
          content: "📷",
          replyToMessageId: photo.replyToMessageId ?? undefined,
        },
        { photo },
      ),
    retry,
    /** Files of messages that arrived before their request finished. */
    localUris,
    pending: outgoing
      .filter(({ key }) => !arrived.has(key))
      .map(
        (
          { key, body, voice, photo, createdAt, failed },
          index,
        ): TimelineMessage => ({
          key,
          // Below zero, so it can never be taken for a saved message.
          id: -1 - index,
          roomId,
          senderId: myUserId,
          senderName: "",
          kind: photo ? "image" : voice ? "voice" : (body.kind ?? "text"),
          content: body.content,
          mediaId: body.mediaId ?? null,
          voice: voice && {
            durationMs: voice.durationMs,
            levels: voice.levels,
          },
          image: photo && { width: photo.width, height: photo.height },
          localUri: (voice ?? photo)?.uri,
          correction: body.correction ?? null,
          replyToMessageId: body.replyToMessageId ?? null,
          reactions: [],
          createdAt,
          status: failed ? "failed" : "sending",
        }),
      ),
  };
}
