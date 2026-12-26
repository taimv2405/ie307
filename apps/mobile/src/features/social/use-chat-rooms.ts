import { useQuery } from "@tanstack/react-query";

import { fetchChatRooms } from "@/lib/social/social-api";

/** The learner's open conversations, shared by the badge and the chats page. */
export function useChatRooms() {
  const query = useQuery({
    queryKey: ["socialRooms"],
    queryFn: fetchChatRooms,
    staleTime: 15_000,
    retry: 1,
  });

  const rooms = (query.data?.rooms ?? []).filter(
    (room) => room.status === "active",
  );
  return {
    query,
    rooms,
    unreadCount: rooms.reduce((total, room) => total + room.unreadCount, 0),
  };
}
