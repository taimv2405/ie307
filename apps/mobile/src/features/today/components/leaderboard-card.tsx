// Lucian UX/UI Prompt #039 & #386 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039 · https://lucianlabs.dev/uxui-prompt/#386

import {
  LEADERBOARD_SCOPES,
  type LeaderboardEntry,
  type LeaderboardScope,
} from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Award, ChevronRight, Globe, Trophy, Users } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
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

import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useMotionMs } from "@/lib/motion";
import { fetchLeaderboard } from "@/lib/social/social-api";
import { cn } from "@/lib/utils";

/** Motion curves ported verbatim from Lucian #039 & #386. */
const U039_PILL_SPRING = Easing.bezier(0.34, 1.45, 0.64, 1);
const U039_EASE = Easing.bezier(0.2, 0.8, 0.2, 1);
const U386_POP_SPRING = Easing.bezier(0.3, 1.6, 0.5, 1);

const TAB_INSET = 4;
const WEB_FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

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

/** Sliding pill tab control ported from Lucian #039 (Sliding pill tabs). */
function ScopeSlidingTabs({
  scope,
  onChange,
}: {
  scope: LeaderboardScope;
  onChange: (next: LeaderboardScope) => void;
}) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const [barWidth, setBarWidth] = useState(0);
  const pillX = useSharedValue(0);

  const activeIndex = LEADERBOARD_SCOPES.indexOf(scope);
  const tabWidth =
    barWidth > TAB_INSET * 2 ? (barWidth - TAB_INSET * 2) / 2 : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;
    const targetX = activeIndex * tabWidth;
    const duration = ms(500);
    pillX.value =
      duration === 0
        ? targetX
        : withTiming(targetX, { duration, easing: U039_PILL_SPRING });
    return () => {
      cancelAnimation(pillX);
    };
  }, [activeIndex, ms, pillX, tabWidth]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
  }));

  const nextScope: LeaderboardScope = scope === "world" ? "friends" : "world";

  return (
    <Pressable
      role="switch"
      testID="leaderboard-scope-toggle"
      aria-checked={scope === "world"}
      aria-label={t("social.leaderboard.title")}
      onPress={() => onChange(nextScope)}
      onLayout={(event) => {
        const w = event.nativeEvent.layout.width;
        if (w > 0 && w !== barWidth) setBarWidth(w);
      }}
      className={cn(
        "relative flex-row rounded-full border-2 border-outline bg-card p-1 active:opacity-95",
        WEB_FOCUS_RING,
      )}
    >
      {tabWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[pillStyle, styles.slidingPill, { width: tabWidth }]}
        >
          <View className="flex-1 rounded-full bg-primary shadow-sm" />
        </Animated.View>
      )}

      {LEADERBOARD_SCOPES.map((item) => {
        const selected = item === scope;
        return (
          <View
            key={item}
            testID={`leaderboard-tab-${item}`}
            pointerEvents="none"
            className="z-10 h-10 flex-1 flex-row items-center justify-center gap-2 rounded-full"
          >
            <Icon
              as={item === "friends" ? Users : Globe}
              size={15}
              className={
                selected ? "text-primary-foreground" : "text-foreground/75"
              }
            />
            <Text
              className={cn(
                "text-sm font-extrabold",
                selected ? "text-primary-foreground" : "text-foreground/75",
              )}
            >
              {t(`social.leaderboard.tabs.${item}`)}
            </Text>
          </View>
        );
      })}
    </Pressable>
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
  entry: LeaderboardEntry;
  rank: PodiumRank;
  isDark: boolean;
  pointsUnit: string;
  youLabel: string;
  onSelectProfile: (entry: LeaderboardEntry) => void;
}) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const cfg = PODIUM_THEME[rank];
  const riseY = useSharedValue(22);
  const fade = useSharedValue(0);

  useEffect(() => {
    const duration = ms(560);
    if (duration === 0) {
      riseY.value = 0;
      fade.value = 1;
      return;
    }
    riseY.value = 22;
    fade.value = 0;
    riseY.value = withDelay(
      ms(cfg.delayMs),
      withTiming(0, { duration, easing: U386_POP_SPRING }),
    );
    fade.value = withDelay(
      ms(cfg.delayMs),
      withTiming(1, { duration: ms(320), easing: U039_EASE }),
    );
    return () => {
      cancelAnimation(riseY);
      cancelAnimation(fade);
    };
  }, [cfg.delayMs, entry.userId, fade, ms, riseY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateY: riseY.value }],
  }));

  const gradId = `podiumGrad-${rank}-${isDark ? "d" : "l"}`;
  const shortName = entry.name.split(" (")[0] ?? entry.name;

  return (
    <Animated.View style={[animStyle, styles.podiumCol]}>
      {rank === 1 && <GoldCrown />}

      {/* Avatar framed inside metallic rank ring (#386 aesthetic) — tap to view profile */}
      <Pressable
        role="button"
        testID={`leaderboard-avatar-${rank}`}
        aria-label={t("social.profile.viewPartner", { name: entry.name })}
        onPress={() => onSelectProfile(entry)}
        className="relative items-center justify-center active:opacity-80"
      >
        <View
          style={{
            padding: 3,
            borderRadius: 999,
            borderWidth: rank === 1 ? 3 : 2.5,
            // Their own frame takes the place of the metal ring.
            borderColor: entry.look?.frame ? "transparent" : cfg.ring,
            backgroundColor: isDark ? "#131C2E" : "#FFFFFF",
          }}
        >
          <UserAvatar
            name={entry.name}
            avatarUrl={entry.avatarUrl}
            look={entry.look}
            size={cfg.avatarSize}
          />
        </View>

        {entry.isOnline && (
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
            {rank}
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
            {entry.level}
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
            {entry.totalPoints}
          </Text>
          <Text className="text-[10px] font-bold text-muted-foreground">
            {pointsUnit}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

function RankedRowCard({
  entry,
  index,
  pointsUnit,
  youLabel,
  examsLabel,
  direction,
  onSelectProfile,
}: {
  entry: LeaderboardEntry;
  index: number;
  pointsUnit: string;
  youLabel: string;
  examsLabel: string;
  direction: number;
  onSelectProfile: (entry: LeaderboardEntry) => void;
}) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const slideX = useSharedValue(0);
  const opacity = useSharedValue(1);

  // Staggered row entrance from Lucian #039 (45ms per row, 550ms spring)
  useEffect(() => {
    const duration = ms(520);
    if (duration === 0 || direction === 0) {
      slideX.value = 0;
      opacity.value = 1;
      return;
    }
    const delay = ms(index * 45);
    slideX.value = direction * 30;
    opacity.value = 0;
    slideX.value = withDelay(
      delay,
      withTiming(0, { duration, easing: U039_PILL_SPRING }),
    );
    opacity.value = withDelay(
      delay,
      withTiming(1, { duration: ms(320), easing: U039_EASE }),
    );
    return () => {
      cancelAnimation(slideX);
      cancelAnimation(opacity);
    };
  }, [direction, index, ms, opacity, slideX]);

  const rowStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: slideX.value }],
  }));

  return (
    <Animated.View style={rowStyle}>
      <View
        className={cn(
          "flex-row items-center gap-3 px-4 py-3.5",
          entry.isMe && "bg-primary-container/45",
        )}
      >
        {/* Rank slot */}
        <View className="w-7 items-center">
          <Text
            style={{ fontVariant: ["tabular-nums"] }}
            className={cn(
              "text-sm font-black",
              entry.isMe ? "text-primary" : "text-muted-foreground",
            )}
          >
            {entry.rank}
          </Text>
        </View>

        {/* Avatar + live status dot — tap to inspect profile */}
        <Pressable
          role="button"
          testID={`leaderboard-avatar-${entry.rank}`}
          aria-label={t("social.profile.viewPartner", { name: entry.name })}
          hitSlop={6}
          onPress={() => onSelectProfile(entry)}
          className="relative active:opacity-75"
        >
          <UserAvatar
            name={entry.name}
            avatarUrl={entry.avatarUrl}
            look={entry.look}
            size={42}
          />
          {entry.isOnline && (
            <View className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-success" />
          )}
        </Pressable>

        {/* Learner info */}
        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row items-center gap-1.5">
            <Text
              numberOfLines={1}
              className="shrink text-[15px] font-extrabold text-foreground"
            >
              {entry.name}
            </Text>
            {entry.isMe && (
              <View className="rounded-full bg-primary px-2 py-0.5">
                <Text className="text-[10px] font-extrabold text-primary-foreground">
                  {youLabel}
                </Text>
              </View>
            )}
          </View>

          <View className="flex-row items-center gap-2">
            <View className="rounded-md bg-primary-container/75 px-1.5 py-0.5">
              <Text className="text-[10px] font-black text-primary-container-foreground">
                JLPT {entry.level}
              </Text>
            </View>
            {entry.examsPassed > 0 && (
              <View className="flex-row items-center gap-1">
                <Icon as={Award} size={11} className="text-warm" />
                <Text className="text-[11px] font-bold text-muted-foreground">
                  {examsLabel}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Clean right-aligned score chip */}
        <View
          className={cn(
            "shrink-0 items-end rounded-2xl px-3 py-1.5",
            entry.isMe ? "bg-primary/15" : "bg-secondary/80",
          )}
        >
          <Text
            style={{ fontVariant: ["tabular-nums"] }}
            className="text-sm font-black text-foreground"
          >
            {entry.totalPoints}
          </Text>
          <Text className="text-[10px] font-bold text-muted-foreground">
            {pointsUnit}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

export function LeaderboardCard() {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const [scope, setScope] = useState<LeaderboardScope>("world");
  const [slideDir, setSlideDir] = useState(0);
  const [selectedProfile, setSelectedProfile] =
    useState<LeaderboardEntry | null>(null);

  const { data, isPending } = useQuery({
    queryKey: ["socialLeaderboard", scope],
    queryFn: () => fetchLeaderboard(scope),
    staleTime: 30_000,
    retry: 1,
  });

  function handleScopeChange(next: LeaderboardScope) {
    if (next === scope) return;
    const prevIdx = LEADERBOARD_SCOPES.indexOf(scope);
    const nextIdx = LEADERBOARD_SCOPES.indexOf(next);
    setSlideDir(nextIdx > prevIdx ? 1 : -1);
    setScope(next);
  }

  const entries = data?.entries ?? [];
  const myRank = data?.myRank ?? null;
  const onlineCount = data?.onlineCount ?? 0;

  const hasPodium = entries.length >= 2;
  const first = entries[0] ?? null;
  const second = entries[1] ?? null;
  const third = entries[2] ?? null;
  const listEntries = hasPodium ? entries.slice(3) : entries;

  const personAhead =
    myRank && myRank.rank > 1
      ? (entries.find((e) => e.rank === myRank.rank - 1) ?? null)
      : null;
  const pointsToNext =
    personAhead && myRank
      ? Math.max(1, personAhead.totalPoints - myRank.totalPoints + 1)
      : 0;

  const showFriendsEmptyCta =
    scope === "friends" && !isPending && entries.length <= 1;

  return (
    <View testID="social-leaderboard-card" className="gap-4">
      {/* Section Header */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2.5">
          <View className="h-9 w-9 items-center justify-center rounded-2xl bg-warm-container">
            <Icon as={Trophy} size={18} className="text-warm" />
          </View>
          <View>
            <Text className="text-xl font-black tracking-tight text-foreground">
              {t("social.leaderboard.title")}
            </Text>
            <Text className="text-xs font-semibold text-muted-foreground">
              {t(`social.leaderboard.scopeSubtitle.${scope}`)}
            </Text>
          </View>
        </View>

        {onlineCount > 0 && (
          <View className="flex-row items-center gap-1.5 rounded-full bg-success-container px-2.5 py-1">
            <View className="h-2 w-2 rounded-full bg-success" />
            <Text className="text-[11px] font-extrabold text-success">
              {t("social.onlineCount", { count: onlineCount })}
            </Text>
          </View>
        )}
      </View>

      {/* 2-Board Sliding Pill Switcher: Bạn bè | Thế giới (#039) */}
      <ScopeSlidingTabs scope={scope} onChange={handleScopeChange} />

      {isPending ? (
        <View className="items-center rounded-[30px] border border-outline bg-card py-16">
          <ActivityIndicator />
        </View>
      ) : entries.length === 0 ? (
        <View className="items-center rounded-[30px] border border-outline bg-card px-6 py-12">
          <Text className="text-center text-sm font-semibold text-muted-foreground">
            {t("social.leaderboard.empty")}
          </Text>
        </View>
      ) : (
        <>
          {/* Hero Top-3 Stepped Podium */}
          {hasPodium && first && (
            <View className="relative overflow-hidden rounded-[30px] border border-outline bg-card px-4 pt-5">
              {/* Soft atmospheric spotlight backdrop */}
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
                    <Stop
                      offset="0%"
                      stopColor={isDark ? "#18243C" : "#EEF6FF"}
                    />
                    <Stop
                      offset="100%"
                      stopColor={isDark ? "#11192A" : "#FFFFFF"}
                    />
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
                {second ? (
                  <PodiumColumn
                    key={`${scope}-p2-${second.userId}`}
                    entry={second}
                    rank={2}
                    isDark={isDark}
                    pointsUnit={t("social.leaderboard.pointsUnit")}
                    youLabel={t("social.leaderboard.you")}
                    onSelectProfile={setSelectedProfile}
                  />
                ) : (
                  <View className="flex-1" />
                )}

                <PodiumColumn
                  key={`${scope}-p1-${first.userId}`}
                  entry={first}
                  rank={1}
                  isDark={isDark}
                  pointsUnit={t("social.leaderboard.pointsUnit")}
                  youLabel={t("social.leaderboard.you")}
                  onSelectProfile={setSelectedProfile}
                />

                {third ? (
                  <PodiumColumn
                    key={`${scope}-p3-${third.userId}`}
                    entry={third}
                    rank={3}
                    isDark={isDark}
                    pointsUnit={t("social.leaderboard.pointsUnit")}
                    youLabel={t("social.leaderboard.you")}
                    onSelectProfile={setSelectedProfile}
                  />
                ) : (
                  <View className="flex-1" />
                )}
              </View>
            </View>
          )}

          {/* Your Rank Spotlight Strip */}
          {myRank && (
            <View className="flex-row items-center justify-between gap-3 rounded-[22px] border border-primary/30 bg-primary-container/50 px-4 py-3">
              <View className="min-w-0 flex-1 flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary">
                  <Text
                    style={{ fontVariant: ["tabular-nums"] }}
                    className="text-sm font-black text-primary-foreground"
                  >
                    #{myRank.rank}
                  </Text>
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="text-sm font-extrabold text-foreground">
                    {t("social.leaderboard.mySummaryTitle", {
                      rank: myRank.rank,
                    })}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    {personAhead
                      ? t("social.leaderboard.pointsToNext", {
                          points: pointsToNext,
                          rank: myRank.rank - 1,
                        })
                      : t("social.leaderboard.leadingHint")}
                  </Text>
                </View>
              </View>

              <View className="items-end">
                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className="text-base font-black text-primary"
                >
                  {myRank.totalPoints}
                </Text>
                <Text className="text-[10px] font-bold text-muted-foreground">
                  {t("social.leaderboard.pointsUnit")}
                </Text>
              </View>
            </View>
          )}

          {/* Seamless Unified Ranked List (#4+ or full friends list) */}
          {listEntries.length > 0 && (
            <View className="overflow-hidden rounded-[26px] border-2 border-outline bg-card">
              {listEntries.map((entry, idx) => (
                <View key={`${scope}-${entry.userId}`}>
                  {idx > 0 && <View className="mx-4 h-px bg-border" />}
                  <RankedRowCard
                    entry={entry}
                    index={idx}
                    pointsUnit={t("social.leaderboard.pointsUnit")}
                    youLabel={t("social.leaderboard.you")}
                    examsLabel={t("social.leaderboard.examsPassed", {
                      count: entry.examsPassed,
                    })}
                    direction={slideDir}
                    onSelectProfile={setSelectedProfile}
                  />
                </View>
              ))}
            </View>
          )}

          {/* Empty friends callout inviting learner to Match tab */}
          {showFriendsEmptyCta && (
            <Pressable
              role="button"
              onPress={() => router.navigate("/match")}
              className={cn(
                "flex-row items-center justify-between gap-3 rounded-[24px] border border-dashed border-primary/40 bg-card px-4 py-4 active:opacity-80",
                WEB_FOCUS_RING,
              )}
            >
              <View className="min-w-0 flex-1 flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary-container">
                  <Icon
                    as={Users}
                    size={20}
                    className="text-primary-container-foreground"
                  />
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="text-sm font-extrabold text-foreground">
                    {t("social.leaderboard.friendsCtaTitle")}
                  </Text>
                  <Text className="text-xs font-semibold text-muted-foreground">
                    {t("social.leaderboard.friendsEmptyHint")}
                  </Text>
                </View>
              </View>
              <Icon as={ChevronRight} size={18} className="text-primary" />
            </Pressable>
          )}
        </>
      )}

      <LearnerProfileModal
        visible={selectedProfile !== null}
        userId={selectedProfile?.userId ?? null}
        fallback={
          selectedProfile
            ? {
                name: selectedProfile.name,
                avatarUrl: selectedProfile.avatarUrl,
                look: selectedProfile.look,
                level: selectedProfile.level,
                isOnline: selectedProfile.isOnline,
              }
            : undefined
        }
        onClose={() => setSelectedProfile(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  slidingPill: {
    position: "absolute",
    top: TAB_INSET,
    bottom: TAB_INSET,
    left: TAB_INSET,
  },
  podiumCol: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
});
