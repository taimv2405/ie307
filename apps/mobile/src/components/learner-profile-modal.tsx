import type { CityId, JlptLevel, ProfileLook } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useIsFocused } from "expo-router/react-navigation";
import { Award, BadgeCheck, Calendar, Trophy, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";

import { CityLabel } from "@/components/city-label";
import { InterestTags } from "@/components/interest-chips";
import { type LookTab, ProfileBanner } from "@/components/look/profile-banner";
import {
  MyProfileFields,
  type ProfileField,
} from "@/components/my-profile-fields";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";
import { getStyleName } from "@/lib/look/style-parts";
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
  onClose: () => void;
};

function formatJoinDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

/** Names what they picked, so it can be found in the look studio. */
function LookTags({ look }: { look: ProfileLook | null }) {
  const { t } = useTranslation();
  if (!look) return null;

  const tags = [
    look.picture === "drawing" &&
      look.drawing &&
      t("social.profile.style", { name: getStyleName(look.drawing.style) }),
    look.frame &&
      t("social.profile.frame", { name: t(`look.frames.${look.frame}`) }),
    look.cover &&
      t("social.profile.cover", { name: getStyleName(look.cover.style) }),
  ].filter((tag) => typeof tag === "string");

  return (
    tags.length > 0 && (
      <View
        testID="profile-look-tags"
        className="flex-row flex-wrap justify-center gap-1.5"
      >
        {tags.map((tag) => (
          <View key={tag} className="rounded-full bg-muted px-2.5 py-1">
            <Text className="text-[11px] font-bold text-muted-foreground">
              {tag}
            </Text>
          </View>
        ))}
      </View>
    )
  );
}

/** Someone's profile. On one's own, everything they can change is editable. */
export function LearnerProfileModal({
  visible,
  userId,
  fallback,
  onClose,
}: LearnerProfileModalProps) {
  const { t } = useTranslation();
  const user = useAuthUser();
  const me = user?.id === String(userId) ? user : null;
  // Steps aside for the look studio and is back, updated, when that closes.
  const isFocused = useIsFocused();
  const [editing, setEditing] = useState<ProfileField | null>(null);

  const { data, isPending } = useQuery({
    queryKey: ["socialProfile", userId],
    queryFn: () => fetchLearnerProfile(userId!),
    enabled: visible && userId !== null,
    staleTime: 30_000,
    retry: 1,
  });

  const name = me?.name ?? data?.name ?? fallback?.name ?? "";
  // The photo and the look belong together: taking the photo from one answer
  // and the look from another could show a photo its owner replaced.
  const { avatarUrl, look } = me ??
    data ??
    fallback ?? { avatarUrl: null, look: null };
  const level = data?.level ?? fallback?.level ?? "N5";
  const isOnline = data?.isOnline ?? fallback?.isOnline ?? me !== null;
  const city = data ? data.city : (fallback?.city ?? null);

  function requestClose() {
    if (editing) setEditing(null);
    else onClose();
  }

  function openLook(tab: LookTab) {
    setEditing(null);
    router.push({ pathname: "/look", params: { tab } });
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

        <View className="max-h-[82%] w-full max-w-xl self-center rounded-t-[30px] border-t-2 border-outline bg-card px-5 pb-8 pt-4">
          <View className="mb-3 h-1.5 w-11 self-center rounded-full bg-muted" />

          <View className="mb-2 flex-row items-center justify-between">
            <View className="flex-1">
              <Text role="heading" className="text-base font-black">
                {me
                  ? t("social.profile.mine.title")
                  : t("social.profile.title")}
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
            contentContainerClassName="items-center gap-4 pb-2 pt-2"
          >
            <ProfileBanner
              name={name}
              avatarUrl={avatarUrl}
              look={look}
              isOnline={isOnline}
              onEdit={me ? openLook : undefined}
            />

            {me ? (
              <MyProfileFields
                user={me}
                status={status}
                editing={editing}
                onEdit={setEditing}
                onOpenLook={openLook}
              />
            ) : (
              <>
                <View className="items-center gap-1.5">
                  <Text className="text-center text-xl font-black">{name}</Text>
                  <View className="flex-row items-center gap-2">
                    <View className="rounded-full bg-primary-container px-3 py-1">
                      <Text className="text-xs font-extrabold text-primary-container-foreground">
                        JLPT {level}
                      </Text>
                    </View>
                    {status}
                  </View>
                  {city && (
                    <CityLabel
                      city={city}
                      showDistance
                      className="text-[13px] text-foreground"
                    />
                  )}
                </View>
                <LookTags look={look} />
              </>
            )}

            {isPending && !data ? (
              <View className="py-6">
                <ActivityIndicator />
              </View>
            ) : data ? (
              <>
                {!me && (
                  <Text className="px-2 text-center text-sm font-medium leading-5 text-muted-foreground">
                    {data.bio}
                  </Text>
                )}

                {/* 3-Column Stats */}
                <View className="w-full flex-row gap-2.5">
                  <View className="flex-1 items-center gap-1 rounded-2xl border border-outline bg-background px-2 py-3">
                    <Icon as={Trophy} size={17} className="text-warm" />
                    <Text
                      style={{ fontVariant: ["tabular-nums"] }}
                      className="text-base font-black text-foreground"
                    >
                      {data.rank ? `#${data.rank}` : "—"}
                    </Text>
                    <Text className="text-[11px] font-bold text-muted-foreground">
                      {t("social.profile.rank")}
                    </Text>
                  </View>

                  <View className="flex-1 items-center gap-1 rounded-2xl border border-outline bg-background px-2 py-3">
                    <Icon as={Award} size={17} className="text-primary" />
                    <Text
                      style={{ fontVariant: ["tabular-nums"] }}
                      className="text-base font-black text-foreground"
                    >
                      {data.totalPoints}
                    </Text>
                    <Text className="text-[11px] font-bold text-muted-foreground">
                      {t("social.profile.points")}
                    </Text>
                  </View>

                  <View className="flex-1 items-center gap-1 rounded-2xl border border-outline bg-background px-2 py-3">
                    <Icon as={BadgeCheck} size={17} className="text-success" />
                    <Text
                      style={{ fontVariant: ["tabular-nums"] }}
                      className="text-base font-black text-foreground"
                    >
                      {data.examsPassed}
                    </Text>
                    <Text className="text-[11px] font-bold text-muted-foreground">
                      {t("social.profile.examsPassed")}
                    </Text>
                  </View>
                </View>

                {/* Interests */}
                {!me && data.interests.length > 0 && (
                  <View className="w-full gap-2">
                    <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                      {t("social.profile.interests")}
                    </Text>
                    <InterestTags ids={data.interests} />
                  </View>
                )}

                {/* Joined date */}
                {formatJoinDate(data.joinedAt).length > 0 && (
                  <View className="flex-row items-center gap-1.5 pt-1">
                    <Icon
                      as={Calendar}
                      size={13}
                      className="text-muted-foreground"
                    />
                    <Text className="text-xs font-semibold text-muted-foreground">
                      {t("social.profile.joined", {
                        date: formatJoinDate(data.joinedAt),
                      })}
                    </Text>
                  </View>
                )}
              </>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
