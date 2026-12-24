import type { CityId, JlptLevel } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { Award, Calendar, MessageCircle, Trophy, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";

import { CityLabel } from "@/components/city-label";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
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

export function LearnerProfileModal({
  visible,
  userId,
  fallback,
  onClose,
}: LearnerProfileModalProps) {
  const { t } = useTranslation();

  const { data, isPending } = useQuery({
    queryKey: ["socialProfile", userId],
    queryFn: () => fetchLearnerProfile(userId!),
    enabled: visible && userId !== null,
    staleTime: 30_000,
    retry: 1,
  });

  const name = data?.name ?? fallback?.name ?? "";
  const avatarUrl = data?.avatarUrl ?? fallback?.avatarUrl ?? null;
  const level = data?.level ?? fallback?.level ?? "N5";
  const isOnline = data?.isOnline ?? fallback?.isOnline ?? false;
  const city = data ? data.city : (fallback?.city ?? null);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable
          aria-label={t("social.profile.close")}
          onPress={onClose}
          className="flex-1"
        />

        <View className="max-h-[82%] w-full max-w-xl self-center rounded-t-[30px] border-t-2 border-outline bg-card px-5 pb-8 pt-4">
          <View className="mb-3 h-1.5 w-11 self-center rounded-full bg-muted" />

          <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-base font-black text-foreground">
              {t("social.profile.title")}
            </Text>
            <Pressable
              role="button"
              aria-label={t("social.profile.close")}
              onPress={onClose}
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
            contentContainerClassName="items-center gap-4 pb-2 pt-2"
          >
            {/* Large Avatar + live presence */}
            <View className="relative">
              <View className="rounded-full border-[3px] border-primary/35 p-1">
                <UserAvatar name={name} avatarUrl={avatarUrl} size={84} />
              </View>
              {isOnline && (
                <View className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-[2.5px] border-card bg-success" />
              )}
            </View>

            {/* Name + Level + Online status */}
            <View className="items-center gap-1.5">
              <Text className="text-center text-xl font-black text-foreground">
                {name}
              </Text>
              <View className="flex-row items-center gap-2">
                <View className="rounded-full bg-primary-container px-3 py-1">
                  <Text className="text-xs font-extrabold text-primary-container-foreground">
                    JLPT {level}
                  </Text>
                </View>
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
                    {isOnline
                      ? t("social.chat.online")
                      : t("social.chat.offline")}
                  </Text>
                </View>
              </View>
              {city && (
                <CityLabel
                  city={city}
                  showDistance
                  className="text-[13px] text-foreground"
                />
              )}
            </View>

            {isPending && !data ? (
              <View className="py-6">
                <ActivityIndicator />
              </View>
            ) : data ? (
              <>
                {/* Bio */}
                <Text className="px-2 text-center text-sm font-medium leading-5 text-muted-foreground">
                  {data.bio}
                </Text>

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
                    <Icon
                      as={MessageCircle}
                      size={17}
                      className="text-success"
                    />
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
                {data.interests.length > 0 && (
                  <View className="w-full gap-2">
                    <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                      {t("social.profile.interests")}
                    </Text>
                    <View className="flex-row flex-wrap gap-2">
                      {data.interests.map((tag) => (
                        <View
                          key={tag}
                          className="rounded-full bg-secondary px-3 py-1.5"
                        >
                          <Text className="text-xs font-bold text-foreground">
                            {tag}
                          </Text>
                        </View>
                      ))}
                    </View>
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
      </View>
    </Modal>
  );
}
