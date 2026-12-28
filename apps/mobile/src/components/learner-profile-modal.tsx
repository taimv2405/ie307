import type { CityId, JlptLevel, ProfileLook } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useIsFocused } from "expo-router/react-navigation";
import { Palette, Stamp, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";

import { AiBadge } from "@/components/ai-label";
import { CityLabel } from "@/components/city-label";
import { FriendActions } from "@/components/friend-actions";
import { InterestTags } from "@/components/interest-chips";
import type { LookTab } from "@/components/look/look-tab";
import {
  MyProfileFields,
  type ProfileField,
} from "@/components/my-profile-fields";
import { NameCard } from "@/components/name-card/name-card";
import { ProfileStats } from "@/components/profile-stats";
import { SafetyActions } from "@/components/safety/safety-actions";
import { SeasonScene } from "@/components/season/season-scene";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ApiError } from "@/lib/api";
import { useAuthUser } from "@/lib/auth";
import { toAppLanguage } from "@/lib/i18n";
import { getShownSeason } from "@/lib/look/season";
import { getOpenRoomId } from "@/lib/notifications/open-room";
import { fetchLearnerProfile } from "@/lib/social/social-api";
import { cn } from "@/lib/utils";

const WEB_FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

type LearnerProfileModalProps = {
  visible: boolean;
  userId: number | null;
  fallback?: {
    name: string;
    avatarUrl: string | null;
    look: ProfileLook | null;
    level: JlptLevel;
    isOnline: boolean;
    city?: CityId | null;
  };
  /** The chat it was opened from, for reports. */
  roomId?: string;
  onClose: () => void;
  /** Called after closing, when the learner blocked them here. */
  onBlocked?: () => void;
};

/** The sheet's own padding on both sides. */
const SHEET_PADDING = 40;
const MAX_CARD_WIDTH = 380;

/** Someone's profile. On one's own, everything they can change is editable. */
export function LearnerProfileModal({
  visible,
  userId,
  fallback,
  roomId,
  onClose,
  onBlocked,
}: LearnerProfileModalProps) {
  const { t, i18n } = useTranslation();
  const user = useAuthUser();
  const me = user?.id === String(userId) ? user : null;
  // Steps aside for the look studio and is back, updated, when that closes.
  const isFocused = useIsFocused();
  const [editing, setEditing] = useState<ProfileField | null>(null);

  const { data, error, isPending } = useQuery({
    queryKey: ["socialProfile", userId],
    queryFn: () => fetchLearnerProfile(userId!),
    enabled: visible && userId !== null,
    staleTime: 30_000,
    retry: 1,
  });

  // Also when they blocked this learner, which the server does not tell.
  const isGone = !me && error instanceof ApiError && error.status === 404;

  const name = me?.name ?? data?.name ?? fallback?.name ?? "";
  // The photo and the look belong together: taking the photo from one answer
  // and the look from another could show a photo its owner replaced.
  const { avatarUrl, look } = me ??
    data ??
    fallback ?? { avatarUrl: null, look: null };
  const level = data?.level ?? fallback?.level ?? "N5";
  const isOnline = data?.isOnline ?? fallback?.isOnline ?? me !== null;
  const city = data ? data.city : (fallback?.city ?? null);
  const season = getShownSeason(look);
  const { width } = useWindowDimensions();

  function requestClose() {
    if (editing) setEditing(null);
    else onClose();
  }

  function openLook(tab: LookTab) {
    setEditing(null);
    router.push({ pathname: "/look", params: { tab } });
  }

  function openChat(roomId: string) {
    onClose();
    if (getOpenRoomId() === roomId) return;
    router.push({ pathname: "/chat/[roomId]", params: { roomId } });
  }

  const status = (
    <View
      className={cn(
        "flex-row items-center gap-1.5 rounded-full px-3 py-1",
        isOnline ? "bg-success-container" : "bg-muted",
      )}
    >
      <View
        className={cn(
          "h-2 w-2 rounded-full",
          isOnline ? "bg-success" : "bg-muted-foreground",
        )}
      />
      <Text
        className={cn(
          "text-xs font-extrabold",
          isOnline ? "text-success" : "text-muted-foreground",
        )}
      >
        {isOnline ? t("social.chat.online") : t("social.chat.offline")}
      </Text>
    </View>
  );

  const stats = userId !== null && (
    <ProfileStats
      key={userId}
      userId={userId}
      profile={data}
      isMine={me !== null}
    />
  );

  return (
    <Modal
      visible={visible && isFocused}
      transparent
      animationType="slide"
      onRequestClose={requestClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-end bg-black/50"
      >
        <Pressable
          aria-label={t("social.profile.close")}
          // A stray tap should not lose what is not saved yet.
          onPress={
            editing === null || editing === "level" ? onClose : undefined
          }
          className="flex-1"
        />

        <View className="max-h-[86%] w-full max-w-xl self-center overflow-hidden rounded-t-[30px] border-t-2 border-outline bg-card px-5 pb-8 pt-4">
          {season && <SeasonScene season={season} />}
          <View className="mb-3 h-1.5 w-11 self-center rounded-full bg-muted" />

          <View className="mb-2 flex-row items-center justify-between">
            <View className="flex-1">
              <Text
                role="heading"
                numberOfLines={1}
                className="text-lg font-black"
              >
                {me ? t("social.profile.mine.title") : name}
              </Text>
              {me && (
                <Text className="text-xs font-semibold text-muted-foreground">
                  {t("social.profile.mine.hint")}
                </Text>
              )}
            </View>
            <Pressable
              role="button"
              aria-label={t("social.profile.close")}
              testID="profile-close"
              onPress={requestClose}
              className={cn(
                "h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-75",
                WEB_FOCUS_RING,
              )}
            >
              <Icon as={X} size={18} className="text-foreground" />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            // Reaches the edges of the sheet, or the card's shadow is cut off.
            className="-mx-5"
            contentContainerClassName="items-center gap-4 px-5 pb-2 pt-2"
          >
            <NameCard
              key={userId}
              person={{
                name,
                avatarUrl,
                look,
                level: me?.jlptLevel ?? level,
                city: me?.hideCity ? null : (me?.city ?? city),
                joinedAt: data?.joinedAt,
                stamps: data?.stamps,
              }}
              width={Math.min(width - SHEET_PADDING, MAX_CARD_WIDTH)}
              isLive
              onEditPicture={me ? () => openLook("avatar") : undefined}
            />
            {me && (
              <View className="flex-row flex-wrap justify-center gap-2">
                <Button
                  testID="my-profile-card"
                  variant="secondary"
                  size="sm"
                  onPress={() => openLook("card")}
                >
                  <Icon as={Palette} size={16} />
                  <Text>{t("nameCard.customize")}</Text>
                </Button>
                <Button
                  testID="my-profile-stamps"
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    setEditing(null);
                    router.push("/stamps");
                  }}
                >
                  <Icon as={Stamp} size={16} />
                  <Text>
                    {t("stamps.title")}
                    {data && data.stamps.count > 0 && ` · ${data.stamps.count}`}
                  </Text>
                </Button>
              </View>
            )}

            {me ? (
              <MyProfileFields
                user={me}
                status={status}
                stats={stats}
                editing={editing}
                onEdit={setEditing}
              />
            ) : isGone ? (
              <Text className="py-4 text-center font-semibold text-muted-foreground">
                {t("safety.gone")}
              </Text>
            ) : (
              <>
                <View className="max-w-full flex-row flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
                  {data?.isAi ? <AiBadge /> : status}
                  {city && (
                    <CityLabel
                      city={city}
                      showDistance
                      className="text-[13px] text-foreground"
                    />
                  )}
                </View>
                {stats}
                {userId !== null && (
                  <FriendActions
                    key={`friend-${userId}`}
                    userId={userId}
                    name={name}
                    onOpenChat={openChat}
                  />
                )}
              </>
            )}

            {isGone ? null : isPending && !data && !me ? (
              <View className="py-6">
                <ActivityIndicator />
              </View>
            ) : data ? (
              <>
                {data.isAi && (
                  <Text className="px-2 text-center text-[13px] font-bold leading-5">
                    {t("social.ai.about")}
                  </Text>
                )}
                {!me && (
                  <Text className="px-2 text-center text-sm font-medium leading-5 text-muted-foreground">
                    {(toAppLanguage(i18n.resolvedLanguage) === "en" &&
                      data.bioEn) ||
                      data.bio}
                  </Text>
                )}

                {/* Interests */}
                {!me && data.interests.length > 0 && (
                  <View className="w-full gap-2">
                    <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                      {t("social.profile.interests")}
                    </Text>
                    <InterestTags ids={data.interests} />
                  </View>
                )}
              </>
            ) : null}

            {!me && !isGone && userId !== null && (
              <SafetyActions
                key={`safety-${userId}`}
                userId={userId}
                name={name}
                roomId={roomId}
                onBlocked={() => {
                  onClose();
                  onBlocked?.();
                }}
              />
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
