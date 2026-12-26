import type {
  ChatMessage,
  ChatPartner,
  ChatRoomDetailResponse,
  ChatStreak,
} from "@ie307/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { Bot, ChevronDown } from "lucide-react-native";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";

import { CityLabel } from "@/components/city-label";
import { ErrorState } from "@/components/error-state";
import { FriendActions } from "@/components/friend-actions";
import { GameInviteCard } from "@/components/games/game-invite-card";
import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { LoadingState } from "@/components/loading-state";
import {
  SafetyDialog,
  type SafetyStep,
} from "@/components/safety/safety-dialog";
import { ScreenContainer } from "@/components/screen-container";
import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useAuthUser } from "@/lib/auth";
import { useRoomGames } from "@/lib/games/room-games";
import { type AppLanguage, toAppLanguage } from "@/lib/i18n";
import { useOpenRoom } from "@/lib/notifications/open-room";
import {
  fetchChatRoomDetail,
  markRoomRead,
  reactToMessage,
} from "@/lib/social/social-api";
import { subscribeSocialEvents } from "@/lib/social/social-ws";
import { stopVoice } from "@/lib/voice/voice-player";

import {
  addStatuses,
  buildTimeline,
  type TimelineMessage,
} from "./chat/build-timeline";
import { useOutbox } from "./chat/use-outbox";
import type { Anchor } from "./components/anchored-popover";
import { ChatHeader } from "./components/chat-header";
import { Composer, type ComposerTarget } from "./components/composer";
import { EndChatDialog } from "./components/end-chat-dialog";
import { GameSheet } from "./components/game-sheet";
import { MessageActions } from "./components/message-actions";
import { MessageRow } from "./components/message-row";
import { EmojiPickerSheet } from "./components/tray/emoji-picker-sheet";
import { TypingDots } from "./components/typing-dots";
import { LookupSheet } from "./lookup/lookup-sheet";
import { PhotoViewer } from "./photos/photo-viewer";
import { StreakBar } from "./streak/streak-bar";
import { StreakCelebration } from "./streak/streak-celebration";
import { StreakSheet } from "./streak/streak-sheet";

/** Still counts as reading the newest message, even as a sticker comes in. */
const NEAR_BOTTOM_PX = 160;
const DAY_MS = 24 * 60 * 60 * 1000;
const NO_MESSAGES: ChatMessage[] = [];

function leaveChat() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/chats");
  }
}

export function ChatRoomScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  // Another room must not inherit this one's draft or unsent messages.
  return <ChatRoom key={roomId} roomId={roomId} />;
}

function ChatRoom({ roomId }: { roomId: string }) {
  const { t } = useTranslation();
  const myUserId = Number(useAuthUser()?.id ?? -1);
  const queryClient = useQueryClient();
  const pronounce = usePronunciation();

  const [isTyping, setIsTyping] = useState(false);
  const [target, setTarget] = useState<ComposerTarget | null>(null);
  const [actions, setActions] = useState<{
    message: ChatMessage;
    anchor: Anchor;
  } | null>(null);
  const [reactingTo, setReactingTo] = useState<ChatMessage | null>(null);
  const [viewing, setViewing] = useState<{
    photos: TimelineMessage[];
    startIndex: number;
    anchor: Anchor;
  } | null>(null);
  const [lookup, setLookup] = useState<{ text: string; at: number } | null>(
    null,
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [ending, setEnding] = useState(false);
  const [safetyStep, setSafetyStep] = useState<SafetyStep | null>(null);
  const [pickingGame, setPickingGame] = useState(false);
  const [showsStreak, setShowsStreak] = useState(false);
  useOpenRoom(roomId);

  const games = useRoomGames(roomId);
  const game = games.data?.game;
  const playingId = game?.status === "playing" ? game.id : null;
  const isFocused = useIsFocused();
  useEffect(() => {
    if (playingId === null || !isFocused) return;
    router.push({ pathname: "/game/[roomId]", params: { roomId } });
  }, [isFocused, playingId, roomId]);

  useEffect(() => stopVoice, []);

  const detail = useQuery({
    queryKey: ["socialRoom", roomId],
    queryFn: () => fetchChatRoomDetail(roomId),
    refetchInterval: 10_000,
    retry: 1,
  });
  const room = detail.data?.room;
  const messages = detail.data?.messages ?? NO_MESSAGES;
  const outbox = useOutbox(roomId, messages, myUserId);

  // Messages that were there when the chat opened don't slide in.
  const [openedAtId, setOpenedAtId] = useState<number | null>(null);
  if (room && openedAtId === null) {
    setOpenedAtId(messages.at(-1)?.id ?? 0);
  }

  useEffect(() => {
    return subscribeSocialEvents((event) => {
      if (event.type === "typing" && event.roomId === roomId) {
        setIsTyping(event.isTyping);
      }
      if (
        event.type === "message" &&
        event.roomId === roomId &&
        event.message.senderId !== myUserId
      ) {
        setIsTyping(false);
      }
    });
  }, [myUserId, roomId]);

  const newestReceivedId = messages.findLast(
    (message) => message.senderId !== myUserId,
  )?.id;
  useEffect(() => {
    if (newestReceivedId === undefined) {
      return;
    }
    markRoomRead(roomId)
      .then(() => queryClient.invalidateQueries({ queryKey: ["socialRooms"] }))
      // Tried again with the next message, or when the chat is opened again.
      .catch(() => {});
  }, [newestReceivedId, queryClient, roomId]);

  function setReactions(
    messageId: number,
    update: (reactions: ChatMessage["reactions"]) => ChatMessage["reactions"],
  ) {
    queryClient.setQueryData<ChatRoomDetailResponse>(
      ["socialRoom", roomId],
      (previous) =>
        previous && {
          ...previous,
          messages: previous.messages.map((message) =>
            message.id === messageId
              ? { ...message, reactions: update(message.reactions) }
              : message,
          ),
        },
    );
  }

  function getMyReaction(message: ChatMessage) {
    return (
      message.reactions.find(({ userId }) => userId === myUserId)?.emoji ?? null
    );
  }

  async function react(message: ChatMessage, emoji: string) {
    const next = getMyReaction(message) === emoji ? null : emoji;
    setReactions(message.id, (reactions) => [
      ...reactions.filter(({ userId }) => userId !== myUserId),
      ...(next ? [{ userId: myUserId, emoji: next }] : []),
    ]);
    try {
      const saved = await reactToMessage(roomId, message.id, next);
      setReactions(message.id, () => saved);
    } catch {
      setReactions(message.id, () => message.reactions);
      showErrorToast(t("social.errors.sendFailed"));
    }
  }

  const canAnswer = room?.status === "active";
  const statuses = addStatuses(
    messages,
    myUserId,
    room?.partnerReadMessageId ?? null,
  ).map((message) => ({
    ...message,
    localUri: outbox.localUris.get(message.id),
  }));
  const timeline = buildTimeline(
    outbox.pending.length > 0
      ? [
          ...statuses.map((message) => ({ ...message, status: null })),
          ...outbox.pending,
        ]
      : statuses,
  );

  function openPhoto(pressed: TimelineMessage, anchor: Anchor) {
    const photos = timeline
      .map(({ message }) => message)
      .filter(({ image }) => image !== null);
    const startIndex = photos.findIndex(({ key }) => key === pressed.key);
    setViewing({ photos, startIndex, anchor });
  }

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <KeyboardAvoidingView
        behavior="padding"
        className="w-full max-w-xl flex-1 self-center"
      >
        <ChatHeader
          room={room}
          isTyping={isTyping}
          onBack={leaveChat}
          onOpenProfile={() => setProfileOpen(true)}
          onEndChat={() => setEnding(true)}
          onReport={() => setSafetyStep("report")}
          onBlock={() => setSafetyStep("block")}
          onOpenGames={() => setPickingGame(true)}
          onOpenStreak={() => setShowsStreak(true)}
        />
        {game?.status === "invited" && room && (
          <View className="border-b border-border bg-card px-3 py-2.5">
            <GameInviteCard
              game={game}
              endsAt={games.data?.endsAt ?? null}
              myUserId={myUserId}
              partnerName={room.partner.name}
            />
          </View>
        )}

        {room ? (
          <>
            <StreakBar room={room} onPress={() => setShowsStreak(true)} />
            <MessageList
              sentKey={outbox.pending.at(-1)?.key ?? null}
              streak={room.streak}
            >
              <ChatIntro
                partner={room.partner}
                onOpenProfile={() => setProfileOpen(true)}
              />
              {timeline.map((item) => {
                const { message } = item;
                const isMine = message.senderId === myUserId;
                return (
                  <View key={message.key}>
                    {item.dayStart && <DayDivider iso={item.dayStart} />}
                    <MessageRow
                      item={item}
                      isMine={isMine}
                      partner={room.partner}
                      repliedTo={
                        messages.find(
                          ({ id }) => id === message.replyToMessageId,
                        ) ?? null
                      }
                      isNew={
                        message.id < 0 ||
                        (!isMine && message.id > (openedAtId ?? Infinity))
                      }
                      canReply={canAnswer && message.id > 0}
                      onReply={() => setTarget({ message, mode: "reply" })}
                      onOpenActions={(anchor) => {
                        // An ended chat only offers to read text aloud.
                        if (canAnswer || message.kind === "text") {
                          setActions({ message, anchor });
                        }
                      }}
                      onOpenPhoto={(anchor) => openPhoto(message, anchor)}
                      onLookUp={(text, at) => setLookup({ text, at })}
                      onToggleReaction={(emoji) => {
                        if (canAnswer) void react(message, emoji);
                      }}
                      onRetry={() => outbox.retry(message.key)}
                      onOpenProfile={() => setProfileOpen(true)}
                    />
                  </View>
                );
              })}
              {isTyping && (
                <View className="mt-3.5 flex-row items-end gap-2">
                  <UserAvatar
                    name={room.partner.name}
                    avatarUrl={room.partner.avatarUrl}
                    look={room.partner.look}
                    size={32}
                  />
                  <TypingDots />
                </View>
              )}
            </MessageList>

            {canAnswer ? (
              <Composer
                roomId={roomId}
                target={target}
                targetName={
                  target?.message.senderId === myUserId
                    ? t("social.chat.you")
                    : room.partner.name
                }
                onClearTarget={() => setTarget(null)}
                onSend={outbox.send}
                onSendVoice={outbox.sendVoice}
                onSendPhoto={outbox.sendPhoto}
              />
            ) : (
              <View className="border-t border-border bg-muted px-4 py-4">
                <Text className="text-center text-sm font-bold text-muted-foreground">
                  {t("social.chat.closedNotice")}
                </Text>
              </View>
            )}
          </>
        ) : detail.isPending ? (
          <LoadingState />
        ) : (
          <ErrorState
            title={t("sync.error.title")}
            body={t("sync.error.body")}
            retryLabel={t("sync.error.retry")}
            onRetry={() => void detail.refetch()}
          />
        )}
      </KeyboardAvoidingView>

      {actions && (
        <MessageActions
          message={actions.message}
          anchor={actions.anchor}
          isMine={actions.message.senderId === myUserId}
          canAnswer={canAnswer}
          myReaction={getMyReaction(actions.message)}
          onReact={(emoji) => void react(actions.message, emoji)}
          onMoreReactions={() => setReactingTo(actions.message)}
          onReply={() => setTarget({ message: actions.message, mode: "reply" })}
          onCorrect={() =>
            setTarget({ message: actions.message, mode: "correct" })
          }
          onListen={() => void pronounce(actions.message.content)}
          onLookUp={() =>
            setLookup({
              text: actions.message.correction ?? actions.message.content,
              at: 0,
            })
          }
          onClose={() => setActions(null)}
        />
      )}
      {lookup && <LookupSheet {...lookup} onClose={() => setLookup(null)} />}
      {viewing && room && (
        <PhotoViewer
          {...viewing}
          getSenderName={({ senderId }) =>
            senderId === myUserId ? t("social.chat.you") : room.partner.name
          }
          onClose={() => setViewing(null)}
        />
      )}
      <EmojiPickerSheet
        visible={reactingTo !== null}
        onPick={(emoji) => {
          if (reactingTo) void react(reactingTo, emoji);
          setReactingTo(null);
        }}
        onClose={() => setReactingTo(null)}
      />
      {pickingGame && room && (
        <GameSheet
          roomId={roomId}
          partnerName={room.partner.name}
          record={games.data?.record}
          onClose={() => setPickingGame(false)}
        />
      )}
      {showsStreak && room && (
        <StreakSheet room={room} onClose={() => setShowsStreak(false)} />
      )}
      {ending && (
        <EndChatDialog
          roomId={roomId}
          onClose={() => setEnding(false)}
          onEnded={leaveChat}
        />
      )}
      <LearnerProfileModal
        visible={profileOpen}
        userId={room?.partner.id ?? null}
        fallback={room?.partner}
        roomId={roomId}
        onClose={() => setProfileOpen(false)}
        onBlocked={leaveChat}
      />
      {room && (
        <SafetyDialog
          step={safetyStep}
          userId={room.partner.id}
          name={room.partner.name}
          roomId={roomId}
          onClose={() => setSafetyStep(null)}
          onBlocked={leaveChat}
        />
      )}
    </ScreenContainer>
  );
}

type MessageListProps = {
  /** Changes with each message the learner sends. */
  sentKey: string | null;
  streak: ChatStreak;
  children: ReactNode;
};

/** Follows the newest message, unless the learner scrolled up to read. */
function MessageList({ sentKey, streak, children }: MessageListProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const hasOpenedRef = useRef(false);
  const [isAtBottom, setIsAtBottom] = useState(true);

  useEffect(() => {
    if (sentKey !== null) {
      scrollRef.current?.scrollToEnd({ animated: true });
    }
  }, [sentKey]);

  function follow() {
    if (isAtBottom) {
      scrollRef.current?.scrollToEnd({ animated: hasOpenedRef.current });
    }
    hasOpenedRef.current = true;
  }

  function handleScroll({
    nativeEvent: { contentOffset, contentSize, layoutMeasurement },
  }: NativeSyntheticEvent<NativeScrollEvent>) {
    const below = contentSize.height - layoutMeasurement.height;
    setIsAtBottom(below - contentOffset.y < NEAR_BOTTOM_PX);
  }

  return (
    <View className="flex-1">
      <StreakCelebration streak={streak} />
      <ScrollView
        ref={scrollRef}
        testID="chat-messages"
        contentContainerClassName="grow justify-end px-3 pb-3 pt-6"
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={64}
        onScroll={handleScroll}
        onContentSizeChange={follow}
        onLayout={follow}
      >
        {children}
      </ScrollView>
      {!isAtBottom && (
        <Pressable
          role="button"
          testID="chat-scroll-down"
          aria-label={t("social.chat.scrollDown")}
          onPress={() => scrollRef.current?.scrollToEnd({ animated: true })}
          className="absolute bottom-3 right-3 h-11 w-11 items-center justify-center rounded-full border-2 border-outline bg-card active:opacity-75"
        >
          <Icon as={ChevronDown} size={22} className="text-primary" />
        </Pressable>
      )}
    </View>
  );
}

/** Who this is and where they are, above the first message. */
type ChatIntroProps = { partner: ChatPartner; onOpenProfile: () => void };

function ChatIntro({ partner, onOpenProfile }: ChatIntroProps) {
  const { t } = useTranslation();

  return (
    <View className="mb-auto items-center gap-1.5 px-6 pb-4">
      <Pressable
        role="button"
        testID="chat-intro-avatar"
        aria-label={t("social.profile.viewPartner", { name: partner.name })}
        onPress={onOpenProfile}
        className="active:opacity-75"
      >
        <UserAvatar
          name={partner.name}
          avatarUrl={partner.avatarUrl}
          look={partner.look}
          size={76}
          animated
        />
      </Pressable>
      <Text className="mt-1 text-center text-lg font-black">
        {partner.name}
      </Text>
      {partner.city && (
        <CityLabel
          city={partner.city}
          showDistance
          className="text-[13px] text-foreground"
        />
      )}
      {partner.isAi && (
        <View
          testID="chat-ai-notice"
          className="my-1 max-w-[320px] flex-row items-center gap-3 rounded-2xl bg-muted px-4 py-2.5"
        >
          <Icon as={Bot} size={20} className="text-primary" />
          <Text className="shrink text-[13px] font-semibold leading-[18px]">
            {t("social.ai.notice", { name: partner.name })}
          </Text>
        </View>
      )}
      <Text className="text-center text-[13px] text-muted-foreground">
        {t("social.chat.intro", { name: partner.name })}
      </Text>
      <View className="mt-1.5 w-full max-w-[300px]">
        <FriendActions userId={partner.id} name={partner.name} />
      </View>
    </View>
  );
}

function formatDay(iso: string, language: AppLanguage) {
  const date = new Date(iso);
  return date.toLocaleDateString(language, {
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
