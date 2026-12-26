// Lucian UX/UI Prompt #358 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#358

import type { ChatRoomSummary } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { CircleUserRound, DoorOpen, MessageCircle } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Modal, Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { AiLabel } from "@/components/ai-label";
import { CityLabel } from "@/components/city-label";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { previewMessage } from "@/lib/social/preview-message";
import { fetchChatRoomDetail } from "@/lib/social/social-api";
import { cn } from "@/lib/utils";

import { PopoverMenu } from "./popover-menu";

const PREVIEW_COUNT = 4;

const lift = {
  from: { opacity: 0, transform: [{ scale: 0.86 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
const drop = {
  from: { opacity: 0, transform: [{ translateY: -10 }, { scale: 0.96 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

type ChatPeekProps = {
  room: ChatRoomSummary;
  onOpen: () => void;
  onOpenProfile: () => void;
  onEndChat: () => void;
  onClose: () => void;
};

/** A look at a chat without opening it, so it also stays unread. */
export function ChatPeek({
  room,
  onOpen,
  onOpenProfile,
  onEndChat,
  onClose,
}: ChatPeekProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const { partner } = room;
  const detail = useQuery({
    queryKey: ["socialRoom", room.id],
    queryFn: () => fetchChatRoomDetail(room.id),
    retry: 1,
  });
  const messages = detail.data?.messages.slice(-PREVIEW_COUNT) ?? [];

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center p-6">
        <Pressable
          aria-label={t("social.place.close")}
          testID="popover-backdrop"
          onPress={onClose}
          className="absolute inset-0 bg-black/50"
        />
        <View className="w-full max-w-[360px] gap-3">
          <Animated.View
            style={{
              animationName: lift,
              animationDuration: ms(420),
              animationTimingFunction: LUCIAN_SPRING,
              animationFillMode: "both",
            }}
          >
            <Pressable
              role="button"
              testID="chat-peek"
              aria-label={t("social.rooms.open")}
              onPress={onOpen}
              className="gap-3 rounded-3xl bg-card p-4"
            >
              <View className="flex-row items-center gap-3 border-b border-border pb-3">
                <UserAvatar
                  name={partner.name}
                  avatarUrl={partner.avatarUrl}
                  look={partner.look}
                  size={40}
                />
                <View className="min-w-0 flex-1">
                  <Text numberOfLines={1} className="font-extrabold leading-6">
                    {partner.name}
                  </Text>
                  <View className="flex-row items-center gap-2.5">
                    {partner.isAi && <AiLabel />}
                    {partner.city && (
                      <CityLabel city={partner.city} showDistance />
                    )}
                  </View>
                </View>
              </View>
              <View className="min-h-32 justify-end gap-2">
                {detail.isPending ? (
                  <ActivityIndicator className="my-auto" />
                ) : (
                  messages.map((message) => {
                    const isMine = message.senderId !== partner.id;
                    return (
                      <View
                        key={message.id}
                        className={cn(
                          "max-w-[82%] rounded-2xl px-3 py-2",
                          isMine
                            ? "self-end rounded-br-md bg-primary"
                            : "self-start rounded-bl-md bg-muted",
                        )}
                      >
                        <Text
                          numberOfLines={2}
                          className={cn(
                            "text-[13px] font-semibold leading-[18px]",
                            isMine && "text-primary-foreground",
                          )}
                        >
                          {previewMessage(message, t)}
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>
            </Pressable>
          </Animated.View>

          <Animated.View
            style={{
              width: 228,
              animationName: drop,
              animationDuration: ms(300),
              animationDelay: ms(80),
              animationTimingFunction: LUCIAN_EASE,
              animationFillMode: "both",
            }}
          >
            <PopoverMenu
              items={[
                {
                  id: "open",
                  label: t("social.rooms.open"),
                  icon: MessageCircle,
                  onPress: onOpen,
                },
                {
                  id: "profile",
                  label: t("social.profile.title"),
                  icon: CircleUserRound,
                  onPress: onOpenProfile,
                },
                {
                  id: "end",
                  label: t("social.chat.end"),
                  icon: DoorOpen,
                  destructive: true,
                  onPress: onEndChat,
                },
              ]}
            />
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}
