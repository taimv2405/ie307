import { type ChatMessage, hasJapanese } from "@ie307/contracts";
import {
  BookOpenText,
  PenLine,
  Plus,
  Reply,
  Volume2,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { type Anchor, AnchoredPopover } from "./anchored-popover";
import { MENU_ROW_HEIGHT, type MenuItem, PopoverMenu } from "./popover-menu";

const QUICK_REACTIONS = ["❤️", "😂", "👍", "😮", "😢", "🙏"] as const;
const BAR_HEIGHT = 52;
const WIDTH = 304;

type MessageActionsProps = {
  message: ChatMessage;
  anchor: Anchor;
  isMine: boolean;
  /** False once the chat has ended: messages can still be read aloud. */
  canAnswer: boolean;
  myReaction: string | null;
  onReact: (emoji: string) => void;
  onMoreReactions: () => void;
  onReply: () => void;
  onCorrect: () => void;
  onListen: () => void;
  onLookUp: () => void;
  onClose: () => void;
};

export function MessageActions({
  message,
  anchor,
  isMine,
  canAnswer,
  myReaction,
  onReact,
  onMoreReactions,
  onReply,
  onCorrect,
  onListen,
  onLookUp,
  onClose,
}: MessageActionsProps) {
  const { t } = useTranslation();
  const isText = message.kind === "text";

  function run(action: () => void) {
    return () => {
      onClose();
      action();
    };
  }

  const items: MenuItem[] = [];
  if (canAnswer) {
    items.push({
      id: "reply",
      label: t("social.chat.reply"),
      icon: Reply,
      onPress: run(onReply),
    });
  }
  if (isText) {
    items.push({
      id: "listen",
      label: t("social.chat.listen"),
      icon: Volume2,
      onPress: run(onListen),
    });
  }
  if (isText && hasJapanese(message.correction ?? message.content)) {
    items.push({
      id: "look-up",
      label: t("social.lookup.title"),
      icon: BookOpenText,
      onPress: run(onLookUp),
    });
  }
  if (canAnswer && isText && !isMine) {
    items.push({
      id: "correct",
      label: t("social.chat.correct"),
      icon: PenLine,
      onPress: run(onCorrect),
    });
  }

  return (
    <AnchoredPopover
      anchor={anchor}
      align={isMine ? "end" : "start"}
      width={WIDTH}
      height={
        (canAnswer ? BAR_HEIGHT + 8 : 0) + items.length * MENU_ROW_HEIGHT + 2
      }
      onClose={onClose}
    >
      {canAnswer && (
        <View
          style={{ height: BAR_HEIGHT }}
          className="flex-row items-center justify-between rounded-full border border-outline bg-card px-1.5"
        >
          {QUICK_REACTIONS.map((emoji) => (
            <Pressable
              key={emoji}
              role="button"
              testID={`react-${emoji}`}
              aria-label={`${t("social.chat.react")} ${emoji}`}
              aria-pressed={emoji === myReaction}
              onPress={run(() => onReact(emoji))}
              className={cn(
                "h-10 w-10 items-center justify-center rounded-full active:bg-muted",
                emoji === myReaction && "bg-primary-container",
              )}
            >
              <Text className="text-2xl leading-8" allowFontScaling={false}>
                {emoji}
              </Text>
            </Pressable>
          ))}
          <Pressable
            role="button"
            testID="react-more"
            aria-label={t("social.chat.moreReactions")}
            onPress={run(onMoreReactions)}
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70"
          >
            <Icon as={Plus} size={18} />
          </Pressable>
        </View>
      )}
      <View className="w-52" style={isMine && { alignSelf: "flex-end" }}>
        <PopoverMenu items={items} />
      </View>
    </AnchoredPopover>
  );
}
