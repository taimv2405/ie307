import {
  Check,
  Clock,
  MessageCircle,
  UserCheck,
  UserPlus,
} from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useChangeFriendship,
  useFriendship,
  useOpenFriendChat,
} from "@/lib/social/use-friends";

const HEIGHT = "h-12 sm:h-12";

type FriendActionsProps = {
  userId: number;
  name: string;
  /** Left out inside a chat: there, friends need no buttons. */
  onOpenChat?: (roomId: string) => void;
};

/** Asks, answers, or writes to someone, whichever comes next with them. */
export function FriendActions({
  userId,
  name,
  onOpenChat,
}: FriendActionsProps) {
  const { t } = useTranslation();
  const friendship = useFriendship(userId);
  const change = useChangeFriendship(userId);
  const chat = useOpenFriendChat();
  const [isAskedToRemove, setIsAskedToRemove] = useState(false);
  const busy = change.isPending || chat.isPending;

  function getButtons(): ReactNode {
    if (friendship === "none") {
      return (
        <Button
          testID="friend-add"
          disabled={busy}
          onPress={() => change.mutate("add")}
          className={`flex-1 ${HEIGHT}`}
        >
          <Icon as={UserPlus} size={18} strokeWidth={2.5} />
          <Text>{t("social.friends.add")}</Text>
        </Button>
      );
    }
    if (friendship === "sent") {
      return (
        <>
          <View className="h-12 min-w-0 flex-1 flex-row items-center gap-2 px-1">
            <Icon as={Clock} size={16} className="text-muted-foreground" />
            <Text
              numberOfLines={1}
              className="shrink text-sm font-bold text-muted-foreground"
            >
              {t("social.friends.sent")}
            </Text>
          </View>
          <Button
            testID="friend-cancel"
            variant="secondary"
            disabled={busy}
            onPress={() => change.mutate("remove")}
            className={HEIGHT}
          >
            <Text>{t("social.friends.cancel")}</Text>
          </Button>
        </>
      );
    }
    if (friendship === "received") {
      return (
        <>
          <Button
            testID="friend-decline"
            variant="secondary"
            disabled={busy}
            onPress={() => change.mutate("remove")}
            className={`flex-1 ${HEIGHT}`}
          >
            <Text>{t("social.friends.decline")}</Text>
          </Button>
          <Button
            testID="friend-accept"
            disabled={busy}
            onPress={() => change.mutate("add")}
            className={`flex-1 ${HEIGHT}`}
          >
            <Icon as={Check} size={18} strokeWidth={2.5} />
            <Text>{t("social.friends.accept")}</Text>
          </Button>
        </>
      );
    }
    if (isAskedToRemove) {
      return (
        <>
          <Button
            testID="friend-keep"
            variant="secondary"
            disabled={busy}
            onPress={() => setIsAskedToRemove(false)}
            className={`flex-1 ${HEIGHT}`}
          >
            <Text>{t("social.friends.keep")}</Text>
          </Button>
          <Button
            testID="friend-remove"
            variant="destructive"
            disabled={busy}
            onPress={() =>
              change.mutate("remove", {
                onSuccess: () => setIsAskedToRemove(false),
              })
            }
            className={`flex-1 ${HEIGHT}`}
          >
            <Text>{t("social.friends.remove")}</Text>
          </Button>
        </>
      );
    }
    return (
      <>
        <Button
          testID="friend-chat"
          disabled={busy}
          onPress={() =>
            chat.mutate(userId, { onSuccess: ({ id }) => onOpenChat?.(id) })
          }
          className={`flex-1 ${HEIGHT}`}
        >
          <Icon as={MessageCircle} size={18} strokeWidth={2.5} />
          <Text>{t("social.friends.chat")}</Text>
        </Button>
        <Button
          testID="friend-is-friend"
          variant="secondary"
          disabled={busy}
          onPress={() => setIsAskedToRemove(true)}
          className={HEIGHT}
        >
          <Icon as={UserCheck} size={18} strokeWidth={2.5} />
          <Text>{t("social.friends.isFriend")}</Text>
        </Button>
      </>
    );
  }

  if (friendship === undefined) return null;
  if (friendship === "friends" && !onOpenChat) return null;
  return (
    <View className="w-full gap-2">
      {friendship === "received" && (
        <Text className="text-center text-sm font-bold">
          {t("social.friends.asks", { name })}
        </Text>
      )}
      {friendship === "friends" && isAskedToRemove && (
        <Text className="text-center text-sm font-bold">
          {t("social.friends.removeTitle", { name })}
        </Text>
      )}
      <View className="flex-row gap-2.5">{getButtons()}</View>
      {(change.isError || chat.isError) && (
        <Text
          role="alert"
          className="text-center text-xs font-bold text-destructive"
        >
          {t("social.friends.failed")}
        </Text>
      )}
    </View>
  );
}
