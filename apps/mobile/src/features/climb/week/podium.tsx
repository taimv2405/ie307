// Lucian UX/UI Prompt #386 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#386

import type { WeekEntry } from "@ie307/contracts";
import { useColorScheme } from "nativewind";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);
const POP_SPRING = Easing.bezier(0.3, 1.6, 0.5, 1);

type PodiumRank = 1 | 2 | 3;

const PODIUM_THEME: Record<
  PodiumRank,
  {
    ring: string;
    badgeBg: string;
    badgeText: string;
    pillarTopLight: string;
    pillarBottomLight: string;
    pillarTopDark: string;
    pillarBottomDark: string;
    pillarHeight: number;
    avatarSize: number;
    delayMs: number;
  }
> = {
  1: {
    ring: "#F59E0B",
    badgeBg: "#F59E0B",
    badgeText: "#FFFFFF",
    pillarTopLight: "#FEF3C7",
    pillarBottomLight: "#FDE68A",
    pillarTopDark: "#422E0D",
    pillarBottomDark: "#241908",
    pillarHeight: 88,
    avatarSize: 68,
    delayMs: 80,
  },
  2: {
    ring: "#94A3B8",
    badgeBg: "#64748B",
    badgeText: "#FFFFFF",
    pillarTopLight: "#E2E8F0",
    pillarBottomLight: "#CBD5E1",
    pillarTopDark: "#273244",
    pillarBottomDark: "#182030",
    pillarHeight: 68,
    avatarSize: 54,
    delayMs: 150,
  },
  3: {
    ring: "#D97706",
    badgeBg: "#B45309",
    badgeText: "#FFFFFF",
    pillarTopLight: "#FFEDD5",
    pillarBottomLight: "#FED7AA",
    pillarTopDark: "#3B2214",
    pillarBottomDark: "#21130B",
    pillarHeight: 56,
    avatarSize: 54,
    delayMs: 210,
  },
};

function GoldCrown() {
  return (
    <View className="mb-1">
      <Svg width={30} height={24} viewBox="0 0 30 24">
        <Defs>
          <LinearGradient id="u386Crown" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFE066" />
            <Stop offset="100%" stopColor="#F08C00" />
          </LinearGradient>
        </Defs>
        <Path
          d="M3 18.5L5.2 6.5L11 11.5L15 3.5L19 11.5L24.8 6.5L27 18.5H3Z"
          fill="url(#u386Crown)"
          stroke="#D97706"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <Rect
          x="4.5"
          y="19.5"
          width="21"
          height="2.6"
          rx="1.3"
          fill="#F08C00"
        />
        <Circle cx="15" cy="3.2" r="2" fill="#FFE066" />
        <Circle cx="5" cy="6.2" r="1.6" fill="#FFE066" />
        <Circle cx="25" cy="6.2" r="1.6" fill="#FFE066" />
      </Svg>
    </View>
  );
}

type PodiumProps = {
  /** The first two or three of the board. */
  entries: readonly WeekEntry[];
  onOpenProfile: (entry: WeekEntry) => void;
};

/** The first three on steps, the first one in the middle. */
export function Podium({ entries, onOpenProfile }: PodiumProps) {
  const { t } = useTranslation();
  const isDark = useColorScheme().colorScheme === "dark";

  return (
    <View className="relative overflow-hidden rounded-[30px] border border-outline bg-card px-4 pt-5">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 260"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient
            id={`podiumBg-${isDark ? "d" : "l"}`}
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <Stop offset="0%" stopColor={isDark ? "#18243C" : "#EEF6FF"} />
            <Stop offset="100%" stopColor={isDark ? "#11192A" : "#FFFFFF"} />
          </LinearGradient>
          <RadialGradient
            id={`podiumGlow-${isDark ? "d" : "l"}`}
            cx="50%"
            cy="24%"
            r="52%"
          >
            <Stop
              offset="0%"
              stopColor="#F59E0B"
              stopOpacity={isDark ? 0.22 : 0.16}
            />
            <Stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect
          x="0"
          y="0"
          width="360"
          height="260"
          fill={`url(#podiumBg-${isDark ? "d" : "l"})`}
        />
        <Circle
          cx="180"
          cy="62"
          r="140"
          fill={`url(#podiumGlow-${isDark ? "d" : "l"})`}
        />
      </Svg>

      <View className="flex-row items-end justify-center gap-2.5">
        {([2, 1, 3] as const).map((place) => {
          const entry = entries[place - 1];
          return entry ? (
            <PodiumColumn
              key={entry.partner.id}
              entry={entry}
              rank={place}
              isDark={isDark}
              pointsUnit={t("social.leaderboard.pointsUnit")}
              youLabel={t("social.leaderboard.you")}
              onSelectProfile={onOpenProfile}
            />
          ) : (
            <View key={place} className="flex-1" />
          );
        })}
      </View>
    </View>
  );
}

function PodiumColumn({
  entry,
  rank,
  isDark,
  pointsUnit,
  youLabel,
  onSelectProfile,
}: {
  entry: WeekEntry;
  rank: PodiumRank;
  isDark: boolean;
  pointsUnit: string;
  youLabel: string;
  onSelectProfile: (entry: WeekEntry) => void;
}) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const cfg = PODIUM_THEME[rank];
  const riseY = useSharedValue(22);
  const fade = useSharedValue(0);

  useEffect(() => {
    const duration = ms(560);
    if (duration === 0) {
      riseY.set(0);
      fade.set(1);
      return;
    }
    riseY.set(22);
    fade.set(0);
    riseY.set(
      withDelay(
        ms(cfg.delayMs),
        withTiming(0, { duration, easing: POP_SPRING }),
      ),
    );
    fade.set(
      withDelay(
        ms(cfg.delayMs),
        withTiming(1, { duration: ms(320), easing: EASE }),
      ),
    );
    return () => {
      cancelAnimation(riseY);
      cancelAnimation(fade);
    };
  }, [cfg.delayMs, entry.partner.id, fade, ms, riseY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: fade.get(),
    transform: [{ translateY: riseY.get() }],
  }));

  const gradId = `podiumGrad-${rank}-${isDark ? "d" : "l"}`;
  const shortName = entry.partner.name.split(" (")[0] ?? entry.partner.name;

  return (
    <Animated.View
      style={[animStyle, { flex: 1, minWidth: 0, alignItems: "center" }]}
    >
      {rank === 1 && <GoldCrown />}

      {/* Avatar framed inside metallic rank ring (#386 aesthetic) — tap to view profile */}
      <Pressable
        role="button"
        testID={`leaderboard-avatar-${rank}`}
        aria-label={t("social.profile.viewPartner", {
          name: entry.partner.name,
        })}
        onPress={() => onSelectProfile(entry)}
        className="relative items-center justify-center active:opacity-80"
      >
        <View
          style={{
            padding: 3,
            borderRadius: 999,
            borderWidth: rank === 1 ? 3 : 2.5,
            // Their own frame takes the place of the metal ring.
            borderColor: entry.partner.look?.frame ? "transparent" : cfg.ring,
            backgroundColor: isDark ? "#131C2E" : "#FFFFFF",
          }}
        >
          <UserAvatar
            name={entry.partner.name}
            avatarUrl={entry.partner.avatarUrl}
            look={entry.partner.look}
            size={cfg.avatarSize}
          />
        </View>

        {entry.partner.isOnline && (
          <View
            className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full border-2 border-card bg-success"
            style={{ zIndex: 2 }}
          />
        )}

        {/* Rank medal badge overlapping bottom of avatar ring */}
        <View
          style={{
            backgroundColor: cfg.badgeBg,
            marginTop: -12,
          }}
          className="h-6 min-w-6 items-center justify-center rounded-full border-2 border-card px-1.5"
        >
          <Text
            style={{ color: cfg.badgeText, fontVariant: ["tabular-nums"] }}
            className="text-[11px] font-black"
          >
            {entry.rank}
          </Text>
        </View>
      </Pressable>

      {/* Name + level */}
      <Text
        numberOfLines={1}
        className={cn(
          "mt-1.5 max-w-full px-1 text-center font-extrabold text-foreground",
          rank === 1 ? "text-sm" : "text-xs",
        )}
      >
        {entry.isMe ? youLabel : shortName}
      </Text>

      <View className="mt-0.5 flex-row items-center gap-1">
        <View className="rounded-full bg-primary-container/80 px-1.5 py-0.5">
          <Text className="text-[10px] font-black text-primary-container-foreground">
            {entry.partner.level}
          </Text>
        </View>
      </View>

      {/* Stepped pedestal block */}
      <View
        style={{ height: cfg.pillarHeight }}
        className="mt-2.5 w-full overflow-hidden rounded-t-[20px] border-x border-t border-outline/60"
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 120 100"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop
                offset="0%"
                stopColor={isDark ? cfg.pillarTopDark : cfg.pillarTopLight}
              />
              <Stop
                offset="100%"
                stopColor={
                  isDark ? cfg.pillarBottomDark : cfg.pillarBottomLight
                }
              />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="120" height="100" fill={`url(#${gradId})`} />
        </Svg>

        <View className="flex-1 items-center justify-center px-1">
          <Text
            allowFontScaling={false}
            style={{ fontVariant: ["tabular-nums"] }}
            className={cn(
              "font-black text-foreground",
              rank === 1 ? "text-base" : "text-sm",
            )}
          >
            {entry.points}
          </Text>
          <Text className="text-[10px] font-bold text-muted-foreground">
            {pointsUnit}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}
