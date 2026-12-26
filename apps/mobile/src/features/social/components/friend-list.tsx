import type { ChatPartner } from "@ie307/contracts";
import { Check, MessageCircle, X } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, SectionList, View } from "react-native";

import { CityLabel } from "@/components/city-label";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { LoadingState } from "@/components/loading-state";
import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import {
  useChangeFriendship,
  useFriends,
  useOpenFriendChat,
} from "@/lib/social/use-friends";
import { cn } from "@/lib/utils";

const FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

type FriendListProps = {
  onFindMatch: () => void;
  onOpenRoom: (roomId: string) => void;
};

/** Requests that wait for an answer, then everyone who is a friend. */
export function FriendList({ onFindMatch, onOpenRoom }: FriendListProps) {
  const { t } = useTranslation();
  const query = useFriends();
  const chat = useOpenFriendChat();
  const [profiled, setProfiled] = useState<ChatPartner | null>(null);

  if (query.isPending) return <LoadingState />;
  if (query.data === undefined) {
    return (
      <ErrorState
        title={t("sync.error.title")}
        body={t("sync.error.body")}
        retryLabel={t("sync.error.retry")}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const { friends, requests } = query.data;
  const sections = [
    {
      key: "requests" as const,
      title: t("social.friends.requests", { count: requests.length }),
      data: requests,
    },
    {
      key: "friends" as const,
      title: t("social.friends.all", { count: friends.length }),
      data: friends,
    },
  ].filter(({ data }) => data.length > 0);

  function openChat(friend: ChatPartner) {
    chat.mutate(friend.id, {
      onSuccess: ({ id }) => onOpenRoom(id),
      onError: () => showErrorToast(t("social.friends.failed")),
    });
  }

  return (
    <>
      <SectionList
        className="w-full max-w-xl flex-1 self-center"
        contentContainerClassName="px-2 pb-6"
        sections={sections}
        keyExtractor={({ id }) => String(id)}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text
            role="heading"
            className="px-3 pb-1 pt-4 text-[13px] font-extrabold text-muted-foreground"
          >
            {section.title}
          </Text>
        )}
        renderItem={({ item, section }) =>
          section.key === "requests" ? (
            <RequestRow
              learner={item}
              onOpenProfile={() => setProfiled(item)}
            />
          ) : (
            <LearnerRow
              learner={item}
              onOpenProfile={() => setProfiled(item)}
              onPress={() => openChat(item)}
              disabled={chat.isPending}
            >
              <Icon as={MessageCircle} size={20} className="text-primary" />
            </LearnerRow>
          )
        }
        ListEmptyComponent={
          <View className="items-center gap-6 px-4 pt-2">
            <EmptyState
              title={t("social.friends.emptyTitle")}
              body={t("social.friends.emptyBody")}
              illustration="whale"
            />
            <Button testID="friends-find-match" onPress={onFindMatch}>
              <Text>{t("social.match.start")}</Text>
            </Button>
          </View>
        }
      />
      <LearnerProfileModal
        visible={profiled !== null}
        userId={profiled?.id ?? null}
        fallback={profiled ?? undefined}
        onClose={() => setProfiled(null)}
      />
    </>
  );
}

type RequestRowProps = { learner: ChatPartner; onOpenProfile: () => void };

function RequestRow({ learner, onOpenProfile }: RequestRowProps) {
  const { t } = useTranslation();
  const change = useChangeFriendship(learner.id);

  function answer(choice: "add" | "remove") {
    change.mutate(choice, {
      onError: () => showErrorToast(t("social.friends.failed")),
    });
  }

  return (
    <LearnerRow learner={learner} onOpenProfile={onOpenProfile}>
      <View className="flex-row gap-2">
        <Button
          testID={`request-decline-${learner.id}`}
          variant="secondary"
          disabled={change.isPending}
          aria-label={t("social.friends.declineName", { name: learner.name })}
          onPress={() => answer("remove")}
          className="h-11 w-11 px-0 sm:h-11"
        >
          <Icon as={X} size={18} strokeWidth={2.5} />
        </Button>
        <Button
          testID={`request-accept-${learner.id}`}
          disabled={change.isPending}
          aria-label={t("social.friends.acceptName", { name: learner.name })}
          onPress={() => answer("add")}
          className="h-11 w-11 px-0 sm:h-11"
        >
          <Icon as={Check} size={18} strokeWidth={2.5} />
        </Button>
      </View>
    </LearnerRow>
  );
}

type LearnerRowProps = {
  learner: ChatPartner;
  onOpenProfile: () => void;
  /** Opens the profile as well when left out. */
  onPress?: () => void;
  disabled?: boolean;
  /** What stands at the end of the row. */
  children: ReactNode;
};

function LearnerRow({
  learner,
  onOpenProfile,
  onPress,
  disabled,
  children,
}: LearnerRowProps) {
  const { t } = useTranslation();
  const { id, name, avatarUrl, look, level, isOnline, city } = learner;
  const viewLabel = t("social.profile.viewPartner", { name });
  const isLink = onPress !== undefined;

  return (
    <View className="min-h-[76px] flex-row items-center gap-1.5 px-3">
      <Pressable
        role="button"
        testID={`friend-avatar-${id}`}
        aria-label={viewLabel}
        onPress={onOpenProfile}
        className="active:opacity-75"
      >
        <UserAvatar name={name} avatarUrl={avatarUrl} look={look} size={52} />
        {isOnline && (
          <View className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-[2.5px] border-background bg-success" />
        )}
      </Pressable>
      <Pressable
        role="button"
        testID={`friend-row-${id}`}
        aria-label={isLink ? t("social.friends.chatName", { name }) : viewLabel}
        disabled={disabled}
        onPress={onPress ?? onOpenProfile}
        className={cn(
          "min-w-0 flex-1 flex-row items-center gap-3 rounded-2xl px-2 py-3 active:bg-muted",
          FOCUS_RING,
        )}
      >
        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row items-center gap-1.5">
            <Text
              numberOfLines={1}
              className="shrink text-base font-extrabold leading-6"
            >
              {name}
            </Text>
            <View className="rounded-full bg-primary-container px-2 py-0.5">
              <Text className="text-[10px] font-extrabold text-primary-container-foreground">
                {level}
              </Text>
            </View>
          </View>
          {city ? (
            <CityLabel city={city} />
          ) : (
            <Text className="text-xs font-semibold text-muted-foreground">
              {isOnline ? t("social.chat.online") : t("social.chat.offline")}
            </Text>
          )}
        </View>
        {isLink && children}
      </Pressable>
      {!isLink && children}
    </View>
  );
}
