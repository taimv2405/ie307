import type { ChatMessage, ChatRoomSummary } from "@ie307/contracts";
import { ChevronDown } from "lucide-react-native";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  type FlatListInstance,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  PixelRatio,
  Platform,
  Pressable,
  View,
} from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { type AppLanguage, toAppLanguage } from "@/lib/i18n";
import { formatDate } from "@/lib/i18n/format-date";

import { ChatIntro } from "./chat-intro";
import { type MessageHandlers, MessageRow } from "./message-row";
import { TypingDots } from "./typing-dots";
import type { TimelineItem } from "../chat/build-timeline";
import { StreakCelebration } from "../streak/streak-celebration";

/** Still counts as reading the newest message, even as a sticker comes in. */
const NEAR_BOTTOM_PX = 160;
// Android compares this with physical pixels, not with dp like onScroll.
const AUTOSCROLL_THRESHOLD =
  Platform.OS === "android"
    ? PixelRatio.getPixelSizeForLayoutSize(NEAR_BOTTOM_PX)
    : NEAR_BOTTOM_PX;
const DAY_MS = 24 * 60 * 60 * 1000;

type MessageListProps = {
  /** Oldest first. */
  timeline: TimelineItem[];
  /** The saved messages, to find the ones that others answer. */
  messages: ChatMessage[];
  room: ChatRoomSummary;
  myUserId: number;
  isTyping: boolean;
  /** Changes with each message the learner sends. */
  sentKey: string | null;
  handlers: MessageHandlers;
  onRetry: (key: string) => void;
};

/**
 * Follows the newest message, unless the learner scrolled up to read. The list
 * is upside down, so it opens at the newest message without drawing the rest.
 */
export function MessageList({
  timeline,
  messages,
  room,
  myUserId,
  isTyping,
  sentKey,
  handlers,
  onRetry,
}: MessageListProps) {
  const { t } = useTranslation();
  const { partner } = room;
  const listRef = useRef<FlatListInstance>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);

  // Messages up to this one were already there, and don't slide in.
  const newestId = messages.at(-1)?.id ?? 0;
  const [settledId, setSettledId] = useState(newestId);

  const newestKey = timeline.at(-1)?.message.key;
  const follow = useEffectEvent(() => {
    if (isAtBottom) scrollToNewest();
  });
  useEffect(() => {
    follow();
  }, [newestKey, isTyping]);

  useEffect(() => {
    if (sentKey !== null) {
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
    }
  }, [sentKey]);

  function scrollToNewest() {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }

  function handleScroll({
    nativeEvent: { contentOffset },
  }: NativeSyntheticEvent<NativeScrollEvent>) {
    const isNear = contentOffset.y < NEAR_BOTTOM_PX;
    setIsAtBottom(isNear);
    // Rows far away are taken out, and would slide in again on the way back.
    if (!isNear) setSettledId(newestId);
  }

  const byId = new Map(messages.map((message) => [message.id, message]));
  const newestFirst = [...timeline].reverse();

  return (
    <View className="flex-1">
      <StreakCelebration streak={room.streak} />
      <FlatList
        ref={listRef}
        testID="chat-messages"
        inverted
        data={newestFirst}
        keyExtractor={({ message }) => message.key}
        renderItem={({ item }) => {
          const { message } = item;
          const isMine = message.senderId === myUserId;
          return (
            <View>
              {item.dayStart && <DayDivider iso={item.dayStart} />}
              <MessageRow
                item={item}
                isMine={isMine}
                partner={partner}
                repliedTo={byId.get(message.replyToMessageId ?? 0) ?? null}
                isNew={message.id < 0 || (!isMine && message.id > settledId)}
                canReply={room.status === "active" && message.id > 0}
                handlers={handlers}
                onRetry={message.status === "failed" ? onRetry : undefined}
              />
            </View>
          );
        }}
        initialNumToRender={12}
        maxToRenderPerBatch={6}
        windowSize={7}
        // Keeps the text in place when a message arrives while reading above.
        maintainVisibleContentPosition={{
          minIndexForVisible: 0,
          autoscrollToTopThreshold: AUTOSCROLL_THRESHOLD,
        }}
        contentContainerClassName="grow px-3 pb-6 pt-3"
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={64}
        onScroll={handleScroll}
        ListHeaderComponent={
          isTyping ? (
            <View className="mt-3.5 flex-row items-end gap-2">
              <UserAvatar
                name={partner.name}
                avatarUrl={partner.avatarUrl}
                look={partner.look}
                size={32}
              />
              <TypingDots />
            </View>
          ) : undefined
        }
        ListFooterComponent={
          <ChatIntro partner={partner} onOpenProfile={handlers.onOpenProfile} />
        }
        // A short chat has its first message at the bottom, and this on top.
        ListFooterComponentStyle={{ marginTop: "auto" }}
      />
      {!isAtBottom && (
        <Pressable
          role="button"
          testID="chat-scroll-down"
          aria-label={t("social.chat.scrollDown")}
          onPress={scrollToNewest}
          className="absolute bottom-3 right-3 h-11 w-11 items-center justify-center rounded-full border-2 border-outline bg-card active:opacity-75"
        >
          <Icon as={ChevronDown} size={22} className="text-primary" />
        </Pressable>
      )}
    </View>
  );
}

function formatDay(iso: string, language: AppLanguage) {
  const date = new Date(iso);
  return formatDate(date, language, {
    weekday: "short",
    day: "numeric",
    month: "numeric",
    year:
      date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
}

function DayDivider({ iso }: { iso: string }) {
  const { t, i18n } = useTranslation();
  const day = new Date(iso).toDateString();
  const today = new Date();
  const yesterday = new Date(today.getTime() - DAY_MS);

  return (
    <View className="mt-5 items-center">
      <Text className="rounded-full bg-muted px-3 py-1 text-[11px] font-extrabold text-muted-foreground">
        {day === today.toDateString()
          ? t("social.chat.today")
          : day === yesterday.toDateString()
            ? t("social.chat.yesterday")
            : formatDay(iso, toAppLanguage(i18n.resolvedLanguage))}
      </Text>
    </View>
  );
}
