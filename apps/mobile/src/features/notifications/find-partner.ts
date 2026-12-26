import type {
  ChatPartner,
  ChatRoomDetailResponse,
  ChatRoomsResponse,
} from "@ie307/contracts";
import type { QueryClient } from "@tanstack/react-query";

/** Who a chat is with, if the app has loaded it before. */
export function findPartner(
  queryClient: QueryClient,
  roomId: string,
): ChatPartner | undefined {
  const list = queryClient.getQueryData<ChatRoomsResponse>(["socialRooms"]);
  const detail = queryClient.getQueryData<ChatRoomDetailResponse>([
    "socialRoom",
    roomId,
  ]);
  return (list?.rooms.find(({ id }) => id === roomId) ?? detail?.room)?.partner;
}
