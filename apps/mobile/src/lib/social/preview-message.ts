import type { ChatMessage } from "@ie307/contracts";
import type { TFunction } from "i18next";

/** A message in one line, for a quote, a notification or the list of chats. */
export function previewMessage(
  { kind, content }: Pick<ChatMessage, "kind" | "content">,
  t: TFunction,
) {
  switch (kind) {
    case "gif":
      return t("social.chat.gif");
    case "sticker":
      return t("social.chat.sticker", { emoji: content });
    case "voice":
      return t("social.chat.voice.preview");
    case "image":
      return t("social.chat.photo.preview");
    case "text":
      return content;
  }
}
