import type { ChatPartner } from "@ie307/contracts";
import { Check, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";

import { AiLabel } from "@/components/ai-label";
import { CityLabel } from "@/components/city-label";
import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import {
  useChangeFriendship,
  useOpenFriendChat,
} from "@/lib/social/use-friends";
import { cn } from "@/lib/utils";

const FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

type FriendRequestsProps = {
  requests: ChatPartner[];
  onOpenProfile: (learner: ChatPartner) => void;
};

/** Whoever waits for an answer, above the chats. */
export function FriendRequests({
  requests,
  onOpenProfile,
}: FriendRequestsProps) {
  const { t } = useTranslation();
  if (requests.length === 0) return null;

  return (
    <View
      testID="friend-requests"
      className="mx-2 mb-2 rounded-3xl border-2 border-outline bg-card pb-1 pt-3"
    >
      <Text
        role="heading"
        className="px-4 text-[13px] font-extrabold text-muted-foreground"
      >
        {t("social.friends.requests", { count: requests.length })}
      </Text>
      {requests.map((learner) => (
        <RequestRow
          key={learner.id}
          learner={learner}
          onOpenProfile={() => onOpenProfile(learner)}
        />
      ))}
    </View>
  );
}

type FriendRowProps = {
  friend: ChatPartner;
  onOpenProfile: () => void;
  onOpenRoom: (roomId: string) => void;
};

/** A friend one has no open chat with. */
export function FriendRow({
  friend,
  onOpenProfile,
  onOpenRoom,
}: FriendRowProps) {
  const { t } = useTranslation();
  const chat = useOpenFriendChat();

  return (
    <LearnerRow
      learner={friend}
      note={t("social.friends.noChat")}
      onOpenProfile={onOpenProfile}
      disabled={chat.isPending}
      onPress={() =>
        chat.mutate(friend.id, {
          onSuccess: ({ id }) => onOpenRoom(id),
          onError: () => showErrorToast(t("social.friends.failed")),
        })
      }
    />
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
  /** Stands below the name. */
  note?: string;
  /** What stands at the end of the row. */
  children?: ReactNode;
};

function LearnerRow({
  learner,
  onOpenProfile,
  onPress,
  disabled,
  note,
  children,
}: LearnerRowProps) {
  const { t } = useTranslation();
  const { id, name, avatarUrl, look, level, isOnline, city, isAi } = learner;
  const viewLabel = t("social.profile.viewPartner", { name });

  return (
    <View className="flex-row items-center gap-1.5 px-3">
      <Pressable
        role="button"
        testID={`friend-avatar-${id}`}
        aria-label={viewLabel}
        onPress={onOpenProfile}
        className="active:opacity-75"
      >
        <UserAvatar name={name} avatarUrl={avatarUrl} look={look} size={56} />
        {isOnline && (
          <View className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-[2.5px] border-background bg-success" />
        )}
      </Pressable>
      <Pressable
        role="button"
        testID={`friend-row-${id}`}
        aria-label={
          onPress ? t("social.friends.chatName", { name }) : viewLabel
        }
        disabled={disabled}
        onPress={onPress ?? onOpenProfile}
        className={cn(
          "min-w-0 flex-1 gap-0.5 rounded-2xl px-2 py-4 active:bg-muted",
          FOCUS_RING,
        )}
      >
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
        {note && (
          <Text
            numberOfLines={1}
            className="text-sm font-medium leading-5 text-muted-foreground"
          >
            {note}
          </Text>
        )}
        <View className="flex-row items-center gap-2.5">
          {isAi && <AiLabel />}
          {city && <CityLabel city={city} />}
        </View>
      </Pressable>
      {children}
    </View>
  );
}
