import type { PushContent } from "../notifications/push.service.js";

export function toFriendNotification(
  name: string,
  friendship: "received" | "friends",
): PushContent {
  return {
    kind: "friends",
    title: name,
    body:
      friendship === "received"
        ? { en: "Wants to be your friend", vi: "Muốn kết bạn với bạn" }
        : {
            en: "Accepted your friend request",
            vi: "Đã chấp nhận lời mời kết bạn",
          },
    data: { screen: "friends" },
  };
}
