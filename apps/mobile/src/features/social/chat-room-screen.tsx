import type { ChatMessage, ChatRoomDetailResponse } from "@ie307/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, View } from "react-native";

import { ErrorState } from "@/components/error-state";
import { GameInviteCard } from "@/components/games/game-invite-card";
import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { LoadingState } from "@/components/loading-state";
import {
  SafetyDialog,
  type SafetyStep,
} from "@/components/safety/safety-dialog";
import { ScreenContainer } from "@/components/screen-container";
import { showErrorToast } from "@/components/toast";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useAuthUser } from "@/lib/auth";
import { useRoomGames } from "@/lib/games/room-games";
import { useOpenRoom } from "@/lib/notifications/open-room";
import {
  fetchChatRoomDetail,
  markRoomRead,
  reactToMessage,
} from "@/lib/social/social-api";
import {
  subscribeSocialEvents,
  useSocialPresenceStore,
} from "@/lib/social/social-ws";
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
import { MessageList } from "./components/message-list";
import type { MessageHandlers } from "./components/message-row";
import { EmojiPickerSheet } from "./components/tray/emoji-picker-sheet";
import { LookupSheet } from "./lookup/lookup-sheet";
import { PhotoViewer } from "./photos/photo-viewer";
import { StreakBar } from "./streak/streak-bar";
import { StreakSheet } from "./streak/streak-sheet";

/** The server announces every change, except who comes online. */
const REFRESH_MS = 30_000;
const REFRESH_OFFLINE_MS = 10_000;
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
    message: TimelineMessage;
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

  const isConnected = useSocialPresenceStore(({ connected }) => connected);
  const detail = useQuery({
    queryKey: ["socialRoom", roomId],
    queryFn: () => fetchChatRoomDetail(roomId),
    refetchInterval: isConnected ? REFRESH_MS : REFRESH_OFFLINE_MS,
    retry: 1,
  });
  const room = detail.data?.room;
  const messages = detail.data?.messages ?? NO_MESSAGES;
  const outbox = useOutbox(roomId, messages, myUserId);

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
  const timeline = buildTimeline([
    ...addStatuses(messages, {
      myUserId,
      partnerReadMessageId: room?.partnerReadMessageId ?? null,
      isSending: outbox.pending.length > 0,
      localUris: outbox.localUris,
    }),
    ...outbox.pending,
  ]);

  const handlers: MessageHandlers = {
    onReply: (message) => setTarget({ message, mode: "reply" }),
    onOpenActions: (message, anchor) => {
      // An ended chat only offers to read text aloud.
      if (canAnswer || message.kind === "text") {
        setActions({ message, anchor });
      }
    },
    onOpenPhoto: (message, anchor) => setViewing({ message, anchor }),
    onLookUp: (text, at) => setLookup({ text, at }),
    onToggleReaction: (message, emoji) => {
      if (canAnswer) void react(message, emoji);
    },
    onOpenProfile: () => setProfileOpen(true),
  };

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
              timeline={timeline}
              messages={messages}
              room={room}
              myUserId={myUserId}
              isTyping={isTyping}
              sentKey={outbox.pending.at(-1)?.key ?? null}
              handlers={handlers}
              onRetry={outbox.retry}
            />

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
          timeline={timeline}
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
