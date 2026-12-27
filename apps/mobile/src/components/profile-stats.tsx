import type { ClimbSpot, LearnerProfileResponse } from "@ie307/contracts";
import {
  Award,
  Heart,
  type LucideIcon,
  MountainSnow,
  Trophy,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, Text as RNText, View } from "react-native";
import Animated from "react-native-reanimated";

import { CARD_FONT_FAMILY } from "@/components/name-card/papers";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePressed } from "@/hooks/use-pressed";
import { FLOOR_SIGNS } from "@/lib/climb/floor-names";
import { usePlaceText } from "@/lib/climb/use-known-floors";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";
import { useLikeProfile } from "@/lib/social/use-like-profile";
import { cn } from "@/lib/utils";

const TILE = "flex-1 items-center gap-1 rounded-2xl border-2 px-2 py-3";
const NOT_LOADED = "—";

type ProfileStatsProps = {
  userId: number;
  /** Missing while the profile loads; the tiles already take their place. */
  profile?: LearnerProfileResponse;
  /** Nobody can like their own profile. */
  isMine: boolean;
};

/** Rank, points and likes, and how far they have climbed. On someone else's profile the likes are a button. */
export function ProfileStats({ userId, profile, isMine }: ProfileStatsProps) {
  const { t } = useTranslation();
  const like = useLikeProfile(userId);

  return (
    <View className="w-full gap-2">
      <View className="w-full flex-row gap-2.5">
        <StatTile
          icon={Trophy}
          iconClassName="text-warm"
          value={profile?.rank ? `#${profile.rank}` : NOT_LOADED}
          label={t("social.profile.rank")}
        />
        <StatTile
          icon={Award}
          iconClassName="text-primary"
          value={profile?.totalPoints ?? NOT_LOADED}
          label={t("social.profile.points")}
        />
        {isMine || !profile ? (
          <StatTile
            icon={Heart}
            iconClassName="text-destructive"
            value={profile?.likesCount ?? NOT_LOADED}
            label={t("social.profile.likes")}
          />
        ) : (
          <LikeTile
            count={profile.likesCount}
            isLiked={profile.likedByMe}
            onToggle={() => like.mutate(!profile.likedByMe)}
          />
        )}
      </View>
      {profile?.climb && <ClimbRow spot={profile.climb} isMine={isMine} />}
      {like.isError && (
        <Text
          role="alert"
          className="text-center text-xs font-bold text-destructive"
        >
          {t("social.profile.likeFailed")}
        </Text>
      )}
    </View>
  );
}

function ClimbRow({ spot, isMine }: { spot: ClimbSpot; isMine: boolean }) {
  const hasFont = useCardFonts();
  const place = usePlaceText()(spot, { isMine });
  return (
    <View
      testID="profile-climb"
      className="flex-row items-center gap-2.5 rounded-2xl border-2 border-outline bg-background px-3.5 py-2"
    >
      <Icon as={MountainSnow} size={18} className="text-primary" />
      <Text numberOfLines={1} className="min-w-0 flex-1 text-sm font-extrabold">
        {place.text}
      </Text>
      {place.isKnown && (
        <RNText
          aria-hidden
          allowFontScaling={false}
          className="text-muted-foreground"
          style={{
            fontFamily: hasFont ? CARD_FONT_FAMILY.brush : undefined,
            fontSize: 19,
            lineHeight: 26,
          }}
        >
          {FLOOR_SIGNS[spot.floor]}
        </RNText>
      )}
    </View>
  );
}

function StatValue({ children }: { children: string | number }) {
  return (
    <Text
      numberOfLines={1}
      style={{ fontVariant: ["tabular-nums"] }}
      className="text-base font-black"
    >
      {children}
    </Text>
  );
}

type StatTileProps = {
  icon: LucideIcon;
  iconClassName: string;
  value: string | number;
  label: string;
};

function StatTile({ icon, iconClassName, value, label }: StatTileProps) {
  return (
    <View className={cn(TILE, "border-outline bg-background")}>
      <Icon as={icon} size={17} className={iconClassName} />
      <StatValue>{value}</StatValue>
      <Text className="text-[11px] font-bold text-muted-foreground">
        {label}
      </Text>
    </View>
  );
}

type LikeTileProps = {
  count: number;
  isLiked: boolean;
  onToggle: () => void;
};

function LikeTile({ count, isLiked, onToggle }: LikeTileProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const { pressed, pressHandlers } = usePressed();
  const label = isLiked ? t("social.profile.liked") : t("social.profile.like");

  return (
    <Pressable
      role="button"
      testID="profile-like"
      aria-label={`${label}, ${t("social.profile.likes")}: ${count}`}
      onPress={onToggle}
      {...pressHandlers}
      className={cn(
        TILE,
        "border-destructive active:opacity-90",
        isLiked ? "bg-destructive-container" : "bg-background",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      <Animated.View
        style={{
          transform: [{ scale: pressed ? 0.75 : isLiked ? 1.2 : 1 }],
          transitionProperty: "transform",
          transitionDuration: ms(300),
          transitionTimingFunction: LUCIAN_SPRING,
        }}
      >
        <Icon
          as={Heart}
          size={17}
          fill={isLiked ? "currentColor" : "none"}
          className="text-destructive"
        />
      </Animated.View>
      <StatValue>{count}</StatValue>
      <Text className="text-[11px] font-extrabold text-destructive">
        {label}
      </Text>
    </Pressable>
  );
}
