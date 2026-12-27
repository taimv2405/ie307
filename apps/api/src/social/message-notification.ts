import type { ChatMessage } from "@ie307/contracts";
import type { PushContent } from "../notifications/push.service.js";

const MAX_LENGTH = 140;

const KIND_TEXTS: Record<
  Exclude<ChatMessage["kind"], "text">,
  PushContent["body"]
> = {
  sticker: { en: "Sent a sticker", vi: "Đã gửi một nhãn dán" },
  gif: { en: "Sent a GIF", vi: "Đã gửi một ảnh GIF" },
  voice: { en: "Sent a voice message", vi: "Đã gửi một tin nhắn thoại" },
  image: { en: "Sent a photo", vi: "Đã gửi một ảnh" },
};

export function toMessageNotification(message: ChatMessage): PushContent {
  const { kind, content, senderName, roomId } = message;
  const text =
    content.length > MAX_LENGTH ? `${content.slice(0, MAX_LENGTH)}…` : content;
  return {
    kind: "messages",
    title: senderName,
    body: kind === "text" ? { en: text, vi: text } : KIND_TEXTS[kind],
    data: { roomId },
  };
}
