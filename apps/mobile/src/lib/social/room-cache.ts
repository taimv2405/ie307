import {
  addToStreak,
  type ChatMessage,
  type ChatRoomDetailResponse,
  type ChatRoomSummary,
  getDayKey,
} from "@ie307/contracts";
import type { QueryClient } from "@tanstack/react-query";

/** Learners who meet again get their old chat back, which may have ended. */
export function putRoom(queryClient: QueryClient, room: ChatRoomSummary) {
  queryClient.setQueryData<ChatRoomDetailResponse>(
    ["socialRoom", room.id],
    (known) => known && { ...known, room },
  );
  void queryClient.invalidateQueries({ queryKey: ["socialRoom", room.id] });
  void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
}

/** Adds a message that was sent or received to its chat, once. */
export function putMessage(queryClient: QueryClient, message: ChatMessage) {
  queryClient.setQueryData<ChatRoomDetailResponse>(
    ["socialRoom", message.roomId],
    (known) => {
      if (!known || known.messages.some(({ id }) => id === message.id)) {
        return known;
      }
      const { room, messages } = known;
      const writer = message.senderId === room.partner.id ? "partner" : "me";
      const day = getDayKey(new Date(message.createdAt));
      return {
        ...known,
        room: { ...room, streak: addToStreak(room.streak, writer, day) },
        messages: [...messages, message],
      };
    },
  );
  void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
}
