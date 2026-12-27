import type { ChatRoomSummary } from "@ie307/contracts";
import type { PushContent } from "../notifications/push.service.js";

export function toMatchNotification({
  id,
  partner,
}: ChatRoomSummary): PushContent {
  return {
    kind: "messages",
    title: partner.name,
    body: {
      en: "You’re matched. Say hello!",
      vi: "Đã ghép đôi với bạn. Vào chào nhau nhé!",
    },
    data: { roomId: id },
  };
}
