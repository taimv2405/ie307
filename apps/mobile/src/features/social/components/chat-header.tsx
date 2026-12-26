import type { ChatRoomSummary } from "@ie307/contracts";
import {
  ArrowLeft,
  Ban,
  CircleUserRound,
  DoorOpen,
  EllipsisVertical,
  Flag,
  Flame,
  Gamepad2,
  UserPlus,
} from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View, type ViewInstance } from "react-native";

import { AiLabel } from "@/components/ai-label";
import { CityLabel } from "@/components/city-label";
import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useChangeFriendship, useFriendship } from "@/lib/social/use-friends";
import { cn } from "@/lib/utils";

import { type Anchor, AnchoredPopover } from "./anchored-popover";
import { MENU_ROW_HEIGHT, type MenuItem, PopoverMenu } from "./popover-menu";
import { StreakBadge } from "../streak/streak-badge";

const FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

type ChatHeaderProps = {
  room: ChatRoomSummary | undefined;
  isTyping: boolean;
  onBack: () => void;
  onOpenProfile: () => void;
  onEndChat: () => void;
  onReport: () => void;
  onBlock: () => void;
  onOpenGames: () => void;
  onOpenStreak: () => void;
};

export function ChatHeader({
  room,
  isTyping,
  onBack,
  onOpenProfile,
  onEndChat,
  onReport,
  onBlock,
  onOpenGames,
  onOpenStreak,
}: ChatHeaderProps) {
  const { t } = useTranslation();
  const menuButtonRef = useRef<ViewInstance>(null);
  const [menuAnchor, setMenuAnchor] = useState<Anchor | null>(null);

  function openMenu() {
    menuButtonRef.current?.measureInWindow((x, y, width, height) =>
      setMenuAnchor({ x, y, width, height }),
    );
  }

  function runFromMenu(action: () => void) {
    return () => {
      setMenuAnchor(null);
      action();
    };
  }

  const partner = room?.partner;
  const partnerId = partner?.id ?? -1;
  const friendship = useFriendship(partnerId);
  const change = useChangeFriendship(partnerId);

  function addFriend() {
    change.mutate("add", {
      onError: () => showErrorToast(t("social.friends.failed")),
    });
  }

  const menuItems: MenuItem[] = [
    {
      id: "profile",
      label: t("social.profile.title"),
      icon: CircleUserRound,
      onPress: runFromMenu(onOpenProfile),
    },
  ];
  if (friendship === "none" || friendship === "received") {
    menuItems.push({
      id: "add-friend",
      label:
        friendship === "none"
          ? t("social.friends.add")
          : t("social.friends.acceptRequest"),
      icon: UserPlus,
      onPress: runFromMenu(addFriend),
    });
  }
  if (room?.status === "active") {
    menuItems.push({
      id: "streak",
      label: t("social.streak.title"),
      icon: Flame,
      onPress: runFromMenu(onOpenStreak),
    });
    menuItems.push({
      id: "end",
      label: t("social.chat.end"),
      icon: DoorOpen,
      onPress: runFromMenu(onEndChat),
    });
  }
  menuItems.push(
    {
      id: "report",
      label: t("safety.report"),
      icon: Flag,
      destructive: true,
      onPress: runFromMenu(onReport),
    },
    {
      id: "block",
      label: t("safety.block"),
      icon: Ban,
      destructive: true,
      onPress: runFromMenu(onBlock),
    },
  );

  return (
    <View className="flex-row items-center gap-1 border-b border-border bg-card px-2 py-2.5">
      <Pressable
        role="button"
        testID="chat-back"
        aria-label={t("social.rooms.title")}
        onPress={onBack}
        className={cn(
          "h-11 w-11 items-center justify-center rounded-full active:bg-muted",
          FOCUS_RING,
        )}
      >
        <Icon as={ArrowLeft} size={22} />
      </Pressable>

      {partner ? (
        <Pressable
          role="button"
          testID="chat-partner-profile-trigger"
          aria-label={t("social.profile.viewPartner", { name: partner.name })}
          onPress={onOpenProfile}
          className={cn(
            "min-w-0 flex-1 flex-row items-center gap-3 rounded-2xl active:opacity-75",
            FOCUS_RING,
          )}
        >
          <View>
            <UserAvatar
              name={partner.name}
              avatarUrl={partner.avatarUrl}
              look={partner.look}
              size={44}
            />
            {partner.isOnline && (
              <View className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-card bg-success" />
            )}
          </View>
          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text
                numberOfLines={1}
                className="shrink text-base font-extrabold leading-6"
              >
                {partner.name}
              </Text>
              <View className="rounded-full bg-primary-container px-2 py-0.5">
                <Text className="text-[10px] font-extrabold text-primary-container-foreground">
                  {partner.level}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-2">
              <StreakBadge streak={room.streak} />
              {/* The dot on the avatar already says whether they are online. */}
              {!isTyping && partner.isAi ? (
                <AiLabel />
              ) : partner.city && !isTyping ? (
                <CityLabel city={partner.city} />
              ) : (
                <Text
                  numberOfLines={1}
                  className={cn(
                    "shrink text-xs font-bold",
                    isTyping ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {isTyping
                    ? t("social.chat.typing")
                    : partner.isOnline
                      ? t("social.chat.online")
                      : t("social.chat.offline")}
                </Text>
              )}
            </View>
          </View>
        </Pressable>
      ) : (
        <Text className="flex-1 text-base font-extrabold">
          {t("social.chat.loading")}
        </Text>
      )}

      {room?.status === "active" && (
        <Pressable
          role="button"
          testID="chat-games"
          aria-label={t("games.pick")}
          onPress={onOpenGames}
          className={cn(
            "h-11 w-11 items-center justify-center rounded-full bg-primary-container active:opacity-75",
            FOCUS_RING,
          )}
        >
          <Icon
            as={Gamepad2}
            size={21}
            className="text-primary-container-foreground"
          />
        </Pressable>
      )}
      {room && (
        <Pressable
          ref={menuButtonRef}
          role="button"
          testID="chat-menu"
          aria-label={t("social.chat.options")}
          onPress={openMenu}
          className={cn(
            "h-11 w-11 items-center justify-center rounded-full active:bg-muted",
            FOCUS_RING,
          )}
        >
          <Icon as={EllipsisVertical} size={20} />
        </Pressable>
      )}

      {menuAnchor && (
        <AnchoredPopover
          anchor={menuAnchor}
          align="end"
          width={228}
          height={MENU_ROW_HEIGHT * menuItems.length}
          onClose={() => setMenuAnchor(null)}
        >
          <PopoverMenu items={menuItems} />
        </AnchoredPopover>
      )}
    </View>
  );
}
