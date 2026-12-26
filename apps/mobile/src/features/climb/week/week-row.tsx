import { getStation, type WeekEntry } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { cn } from "@/lib/utils";

type WeekRowProps = {
  entry: WeekEntry;
  onPress: () => void;
};

export function WeekRow({ entry, onPress }: WeekRowProps) {
  const { t } = useTranslation();
  const { rank, points, partner, spot, isMe } = entry;

  return (
    <Pressable
      role="button"
      testID={`week-row-${rank}`}
      aria-label={t("social.profile.viewPartner", { name: partner.name })}
      onPress={onPress}
      className={cn(
        "min-h-[68px] flex-row items-center gap-3 px-4 py-2.5 active:opacity-75",
        isMe && "bg-primary-container",
      )}
    >
      <Text
        style={{ fontVariant: ["tabular-nums"] }}
        className={cn(
          "w-7 text-center text-sm font-black",
          isMe ? "text-primary-container-foreground" : "text-muted-foreground",
        )}
      >
        {rank}
      </Text>
      <View className="mx-1">
        <UserAvatar
          name={partner.name}
          avatarUrl={partner.avatarUrl}
          look={partner.look}
          size={42}
        />
        {partner.isOnline && (
          <View className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-success" />
        )}
      </View>
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className={cn(
            "text-[15px] font-extrabold leading-5",
            isMe && "text-primary-container-foreground",
          )}
        >
          {isMe
            ? `${partner.name} (${t("social.leaderboard.you")})`
            : partner.name}
        </Text>
        {spot && (
          <Text
            numberOfLines={1}
            className={cn(
              "text-[13px] font-semibold leading-[18px]",
              isMe
                ? "text-primary-container-foreground"
                : "text-muted-foreground",
            )}
          >
            {t("climb.panel.place", {
              floor: t(`climb.floors.${spot.floor}`),
              station: getStation(spot.floor, spot.points),
            })}
          </Text>
        )}
      </View>
      <View className="items-end">
        <Text
          style={{ fontVariant: ["tabular-nums"] }}
          className={cn(
            "text-lg font-black leading-6",
            isMe && "text-primary-container-foreground",
          )}
        >
          {points}
        </Text>
        <Text
          className={cn(
            "text-[11px] font-bold leading-4",
            isMe
              ? "text-primary-container-foreground"
              : "text-muted-foreground",
          )}
        >
          {t("social.leaderboard.pointsUnit")}
        </Text>
      </View>
    </Pressable>
  );
}
