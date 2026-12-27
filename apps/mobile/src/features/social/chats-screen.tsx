import {
  type ChatPartner,
  type ChatRoomSummary,
  COUNTRIES,
  CITIES,
} from "@ie307/contracts";
import { router, Stack } from "expo-router";
import { memo, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Platform, Pressable, View } from "react-native";

import { AiLabel } from "@/components/ai-label";
import { CityLabel } from "@/components/city-label";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { LoadingState } from "@/components/loading-state";
import { ScreenContainer } from "@/components/screen-container";
import { SearchField } from "@/components/search-field";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { type AppLanguage, toAppLanguage } from "@/lib/i18n";
import { formatDate, formatTime } from "@/lib/i18n/format-date";
import { toSearchText } from "@/lib/search-text";
import { previewMessage } from "@/lib/social/preview-message";
import { subscribeSocialEvents } from "@/lib/social/social-ws";
import { useFriends } from "@/lib/social/use-friends";
import { cn } from "@/lib/utils";

import { ChatPeek } from "./components/chat-peek";
import { EndChatDialog } from "./components/end-chat-dialog";
import { FriendRequests, FriendRow } from "./components/friend-rows";
import { NotebookButton } from "./components/notebook-button";
import { NotificationPrompt } from "./components/notification-prompt";
import { StreakBadge } from "./streak/streak-badge";
import { useChatRooms } from "./use-chat-rooms";

/** The time for today's messages, the date for older ones. */
function formatWhen(iso: string, language: AppLanguage) {
  const date = new Date(iso);
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday
    ? formatTime(date, language)
    : formatDate(date, language, { day: "2-digit", month: "2-digit" });
}

function backToMatch() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/match");
  }
}

function openRoom(roomId: string) {
  router.push({ pathname: "/chat/[roomId]", params: { roomId } });
}

function matches(partner: ChatPartner, wanted: string) {
  const city = CITIES.find(({ id }) => id === partner.city);
  const country = city && COUNTRIES[city.country];
  return toSearchText(
    [partner.name, city?.name.vi, city?.name.en, country?.vi, country?.en].join(
      " ",
    ),
  ).includes(wanted);
}

/** The rooms whose partner is typing right now. */
function useTypingRooms() {
  const [roomIds, setRoomIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    return subscribeSocialEvents((event) => {
      if (event.type !== "typing" && event.type !== "message") {
        return;
      }
      setRoomIds((previous) => {
        const next = new Set(previous);
        if (event.type === "typing" && event.isTyping) {
          next.add(event.roomId);
        } else {
          next.delete(event.roomId);
        }
        return next;
      });
    });
  }, []);

  return roomIds;
}

/** Friend requests, then the chats, then friends one has no chat with. */
export function ChatsScreen() {
  const { t } = useTranslation();
  const { query, rooms } = useChatRooms();
  const friendLists = useFriends();
  const typingRooms = useTypingRooms();
  const [search, setSearch] = useState("");
  const [peeked, setPeeked] = useState<ChatRoomSummary | null>(null);
  const [profiled, setProfiled] = useState<ChatPartner | null>(null);
  const [endingId, setEndingId] = useState<string | null>(null);

  const wanted = toSearchText(search);
  const { friends = [], requests = [] } = friendLists.data ?? {};
  const chattingIds = new Set(rooms.map(({ partner }) => partner.id));
  const quietFriends = friends.filter(({ id }) => !chattingIds.has(id));
  const isEmpty = rooms.length + quietFriends.length + requests.length === 0;
  const shown: (ChatRoomSummary | ChatPartner)[] = [
    ...rooms.filter(({ partner }) => matches(partner, wanted)),
    ...quietFriends.filter((friend) => matches(friend, wanted)),
  ];

  function leavePeek(action: (room: ChatRoomSummary) => void) {
    return () => {
      setPeeked(null);
      if (peeked) action(peeked);
    };
  }

  return (
    <ScreenContainer>
      <Stack.Title>{t("social.rooms.title")}</Stack.Title>
      {query.isPending || friendLists.isPending ? (
        <LoadingState />
      ) : query.data === undefined ? (
        <ErrorState
          title={t("sync.error.title")}
          body={t("sync.error.body")}
          retryLabel={t("sync.error.retry")}
          onRetry={() => void query.refetch()}
        />
      ) : isEmpty ? (
        <View className="items-center gap-6 px-4 pt-2">
          <EmptyState
            title={t("social.rooms.emptyShort")}
            body={t("social.rooms.empty")}
            illustration="whale"
          />
          <Button testID="chats-find-match" onPress={backToMatch}>
            <Text>{t("social.match.start")}</Text>
          </Button>
        </View>
      ) : (
        <View className="w-full max-w-xl flex-1 self-center">
          <View className="flex-row items-center gap-3 px-4 pb-2 pt-2">
            <View className="min-w-0 flex-1">
              <SearchField
                testID="chats-search"
                value={search}
                onChangeText={setSearch}
                placeholder={t("social.rooms.search")}
                clearLabel={t("social.chat.tray.clearSearch")}
              />
            </View>
            <NotebookButton />
          </View>
          <NotificationPrompt />
          <FlatList
            data={shown}
            keyExtractor={({ id }) => String(id)}
            keyboardShouldPersistTaps="handled"
            extraData={typingRooms}
            initialNumToRender={8}
            maxToRenderPerBatch={4}
            windowSize={7}
            contentContainerClassName="px-2 pb-6"
            ListHeaderComponent={
              wanted === "" ? (
                <FriendRequests
                  requests={requests}
                  onOpenProfile={setProfiled}
                />
              ) : undefined
            }
            renderItem={({ item }) =>
              "partner" in item ? (
                <ChatRow
                  room={item}
                  isTyping={typingRooms.has(item.id)}
                  onPeek={setPeeked}
                  onOpenProfile={setProfiled}
                />
              ) : (
                <FriendRow
                  friend={item}
                  onOpenProfile={() => setProfiled(item)}
                  onOpenRoom={openRoom}
                />
              )
            }
            ListEmptyComponent={
              wanted === "" ? undefined : (
                <Text className="px-6 py-10 text-center text-sm text-muted-foreground">
                  {t("social.rooms.noResults", { query: search.trim() })}
                </Text>
              )
            }
          />
        </View>
      )}

      {peeked && (
        <ChatPeek
          room={peeked}
          onOpen={leavePeek((room) => openRoom(room.id))}
          onOpenProfile={leavePeek(({ partner }) => setProfiled(partner))}
          onEndChat={leavePeek((room) => setEndingId(room.id))}
          onClose={() => setPeeked(null)}
        />
      )}
      {endingId && (
        <EndChatDialog
          roomId={endingId}
          onClose={() => setEndingId(null)}
          onEnded={() => setEndingId(null)}
        />
      )}
      <LearnerProfileModal
        visible={profiled !== null}
        userId={profiled?.id ?? null}
        fallback={profiled ?? undefined}
        onClose={() => setProfiled(null)}
      />
    </ScreenContainer>
  );
}

type ChatRowProps = {
  room: ChatRoomSummary;
  isTyping: boolean;
  onPeek: (room: ChatRoomSummary) => void;
  onOpenProfile: (partner: ChatPartner) => void;
};

/** Drawn again only when something about this chat changed. */
const ChatRow = memo(function ChatRow({
  room,
  isTyping,
  onPeek,
  onOpenProfile,
}: ChatRowProps) {
  const { t, i18n } = useTranslation();
  const { partner, lastMessage, unreadCount } = room;
  const isUnread = unreadCount > 0;

  const preview = lastMessage
    ? previewMessage(lastMessage, t)
    : room.topicPromptJp;
  const isMine = lastMessage !== null && lastMessage.senderId !== partner.id;
  const peek = () => onPeek(room);

  return (
    <View className="flex-row items-center px-3">
      <Pressable
        role="button"
        testID={`chat-room-avatar-${room.id}`}
        aria-label={t("social.profile.viewPartner", { name: partner.name })}
        delayLongPress={320}
        onPress={() => onOpenProfile(partner)}
        onLongPress={peek}
        className="active:opacity-75"
      >
        <UserAvatar
          name={partner.name}
          avatarUrl={partner.avatarUrl}
          look={partner.look}
          size={56}
        />
        {partner.isOnline && (
          <View className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-[2.5px] border-background bg-success" />
        )}
      </Pressable>

      <Pressable
        role="button"
        testID={`chat-room-row-${room.id}`}
        delayLongPress={320}
        onPress={() => openRoom(room.id)}
        onLongPress={peek}
        accessibilityActions={[
          { name: "longpress", label: t("social.rooms.peek") },
        ]}
        onAccessibilityAction={peek}
        className={cn(
          "ml-1.5 min-w-0 flex-1 gap-0.5 rounded-2xl py-4 pl-2 active:bg-muted",
          Platform.select({
            web: "outline-none hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/60",
          }),
        )}
      >
        <View className="flex-row items-center gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-1.5">
            <Text
              numberOfLines={1}
              className={cn(
                "shrink text-base leading-6",
                isUnread ? "font-black" : "font-extrabold",
              )}
            >
              {partner.name}
            </Text>
            <View className="rounded-full bg-primary-container px-2 py-0.5">
              <Text className="text-[10px] font-extrabold text-primary-container-foreground">
                {partner.level}
              </Text>
            </View>
          </View>
          <Text
            className={cn(
              "text-xs font-semibold",
              isUnread ? "text-primary" : "text-muted-foreground",
            )}
          >
            {formatWhen(
              lastMessage?.createdAt ?? room.updatedAt,
              toAppLanguage(i18n.resolvedLanguage),
            )}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <Text
            numberOfLines={1}
            className={cn(
              "flex-1 text-sm leading-5",
              isTyping
                ? "font-bold text-primary"
                : isUnread
                  ? "font-bold text-foreground"
                  : "font-medium text-muted-foreground",
            )}
          >
            {isTyping
              ? t("social.chat.typing")
              : isMine
                ? t("social.rooms.mine", { text: preview })
                : preview}
          </Text>
          {isUnread && (
            <View
              aria-label={t("social.rooms.unread", { count: unreadCount })}
              className="h-[22px] min-w-[22px] items-center justify-center rounded-full bg-primary px-1.5"
            >
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                className="text-[11px] font-black leading-[14px] text-primary-foreground"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </Text>
            </View>
          )}
        </View>

        <View className="flex-row items-center gap-2.5">
          <StreakBadge streak={room.streak} />
          {partner.isAi && (
            <View className="shrink-0">
              <AiLabel />
            </View>
          )}
          {partner.city && <CityLabel city={partner.city} />}
        </View>
      </Pressable>
    </View>
  );
});
