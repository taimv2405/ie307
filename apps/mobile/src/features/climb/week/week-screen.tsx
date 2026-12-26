import type {
  LeaderboardScope,
  WeekBoardResponse,
  WeekEntry,
} from "@ie307/contracts";
import { router, Stack } from "expo-router";
import { ChevronRight, Clock, Users } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { ErrorState } from "@/components/error-state";
import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { LoadingState } from "@/components/loading-state";
import { ScreenContainer } from "@/components/screen-container";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useWeekBoard } from "@/lib/climb/use-climb";

import { Podium } from "./podium";
import { PointsGuide } from "./points-guide";
import { ScopeTabs } from "./scope-tabs";
import { WeekRow } from "./week-row";

const MINUTE = 60_000;

/** The points of this week; they start over every Monday. */
export function WeekScreen() {
  const { t } = useTranslation();
  const [scope, setScope] = useState<LeaderboardScope>("world");
  const [profile, setProfile] = useState<WeekEntry | null>(null);
  const board = useWeekBoard(scope);

  return (
    <ScreenContainer>
      <Stack.Title>{t("climb.week.title")}</Stack.Title>
      <ScrollView
        testID="week-board"
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-10 pt-2"
      >
        <ScopeTabs scope={scope} onChange={setScope} />
        {board.data ? (
          <Board board={board.data} onOpenProfile={setProfile} />
        ) : board.isError ? (
          <ErrorState
            title={t("climb.failed.title")}
            body={t("climb.failed.body")}
            retryLabel={t("climb.failed.retry")}
            onRetry={() => void board.refetch()}
          />
        ) : (
          <LoadingState />
        )}
      </ScrollView>
      <LearnerProfileModal
        visible={profile !== null}
        userId={profile?.partner.id ?? null}
        fallback={profile?.partner}
        onClose={() => setProfile(null)}
      />
    </ScreenContainer>
  );
}

type BoardProps = {
  board: WeekBoardResponse;
  onOpenProfile: (entry: WeekEntry) => void;
};

function Board({ board, onOpenProfile }: BoardProps) {
  const { t } = useTranslation();
  const { entries, me, scope, lastWeek, climberCount } = board;
  // One learner alone on the steps looks like nobody else came.
  const onSteps = entries.length >= 2 ? entries.slice(0, 3) : [];
  const below = entries.slice(onSteps.length);

  return (
    <>
      <View className="flex-row flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1">
        <TimeLeft endsAt={board.endsAt} />
        <Text className="text-[13px] font-bold text-muted-foreground">
          {t("climb.week.climbers", { count: climberCount })}
        </Text>
      </View>

      {entries.length === 0 && (
        <View className="items-center rounded-[30px] border-2 border-outline bg-card px-6 py-12">
          <Text className="text-center text-base font-bold leading-6 text-muted-foreground">
            {t("climb.week.empty")}
          </Text>
        </View>
      )}
      {onSteps.length > 0 && (
        <Podium entries={onSteps} onOpenProfile={onOpenProfile} />
      )}

      <MyPlace me={me} entries={entries} />

      {below.length > 0 && (
        <View className="overflow-hidden rounded-[26px] border-2 border-outline bg-card">
          {below.map((entry, index) => (
            <View
              key={entry.partner.id}
              className={index > 0 ? "border-t border-border" : ""}
            >
              <WeekRow entry={entry} onPress={() => onOpenProfile(entry)} />
            </View>
          ))}
        </View>
      )}

      {scope === "friends" && climberCount <= 1 && <AddFriends />}

      {lastWeek && (
        <View className="gap-2">
          <View className="px-1">
            <Text role="heading" className="text-lg font-extrabold">
              {t("climb.week.last")}
            </Text>
            {lastWeek.myRank !== null && (
              <Text className="text-sm font-semibold text-muted-foreground">
                {t("climb.week.lastMe", {
                  rank: lastWeek.myRank,
                  count: lastWeek.climberCount,
                })}
              </Text>
            )}
          </View>
          <View className="overflow-hidden rounded-[26px] border-2 border-outline bg-card">
            {lastWeek.winners.map((entry, index) => (
              <View
                key={entry.partner.id}
                className={index > 0 ? "border-t border-border" : ""}
              >
                <WeekRow entry={entry} onPress={() => onOpenProfile(entry)} />
              </View>
            ))}
          </View>
        </View>
      )}
      <PointsGuide />
    </>
  );
}

function TimeLeft({ endsAt }: { endsAt: string }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE);
    return () => clearInterval(timer);
  }, []);

  const minutes = Math.max(
    0,
    Math.floor((new Date(endsAt).getTime() - now) / MINUTE),
  );
  const hours = Math.floor(minutes / 60);
  const time =
    hours >= 24
      ? t("climb.week.days", {
          days: Math.floor(hours / 24),
          hours: hours % 24,
        })
      : t("climb.week.hours", { hours, minutes: minutes % 60 });
  return (
    <View className="flex-row items-center gap-1.5">
      <Icon as={Clock} size={15} className="text-muted-foreground" />
      <Text className="text-[13px] font-bold text-muted-foreground">
        {t("climb.week.left", { time })}
      </Text>
    </View>
  );
}

type MyPlaceProps = Pick<WeekBoardResponse, "me" | "entries">;

function MyPlace({ me, entries }: MyPlaceProps) {
  const { t } = useTranslation();
  const ahead = me && entries.findLast(({ points }) => points > me.points);

  return (
    <View
      testID="week-me"
      className="flex-row items-center gap-3 rounded-[22px] bg-primary-container px-4 py-3"
    >
      <View className="min-w-0 flex-1">
        <Text className="text-base font-extrabold leading-6 text-primary-container-foreground">
          {me ? t("climb.week.me", { rank: me.rank }) : t("climb.week.meNone")}
        </Text>
        <Text className="text-sm font-semibold leading-5 text-primary-container-foreground">
          {!me
            ? t("climb.week.start")
            : ahead
              ? t("climb.week.next", {
                  count: ahead.points - me.points + 1,
                  rank: ahead.rank,
                })
              : t("climb.week.first")}
        </Text>
      </View>
      {me && (
        <Text
          className="text-2xl font-black text-primary-container-foreground"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {me.points}
        </Text>
      )}
    </View>
  );
}

function AddFriends() {
  const { t } = useTranslation();
  return (
    <Pressable
      role="button"
      onPress={() => router.navigate("/match")}
      className="flex-row items-center gap-3 rounded-[24px] border-2 border-dashed border-outline bg-card px-4 py-4 active:opacity-80"
    >
      <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary-container">
        <Icon
          as={Users}
          size={20}
          className="text-primary-container-foreground"
        />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-sm font-extrabold">
          {t("social.leaderboard.friendsCtaTitle")}
        </Text>
        <Text className="text-xs font-semibold text-muted-foreground">
          {t("social.leaderboard.friendsEmptyHint")}
        </Text>
      </View>
      <Icon as={ChevronRight} size={18} className="text-primary" />
    </Pressable>
  );
}
