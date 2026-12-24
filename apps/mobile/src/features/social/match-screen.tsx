import type {
  ChatPartner,
  ChatRoomSummary,
  MatchCondition,
  MatchFilters,
} from "@ie307/contracts";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { router } from "expo-router";
import { useIsFocused } from "expo-router/react-navigation";
import { Check, Shuffle, X } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { CityLabel } from "@/components/city-label";
import { ScreenContainer } from "@/components/screen-container";
import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";
import { useLearningPreferences } from "@/lib/learning/preferences";
import {
  useMatchFilters,
  useMatchFiltersActions,
} from "@/lib/social/match-filters";
import {
  fetchMatchPeople,
  fetchMatchStatus,
  joinMatchQueue,
  leaveMatchQueue,
  previewMatch,
} from "@/lib/social/social-api";
import {
  subscribeSocialEvents,
  useSocialPresenceStore,
} from "@/lib/social/social-ws";
import { cn } from "@/lib/utils";

import { ChatsButton } from "./components/chats-button";
import { MatchFilterSheet } from "./components/match-filter-sheet";
import { MatchFilterTiles } from "./components/match-filter-tiles";
import { MatchOrbit, type MatchState } from "./components/match-orbit";
import { MatchSuggestions } from "./components/match-suggestions";
import { useChatRooms } from "./use-chat-rooms";

/** Long enough to see who was found, and where they are. */
const OPEN_CHAT_DELAY_MS = 2200;
/** Learners come and go, so who fits is asked again this often. */
const ONLINE_REFRESH_MS = 20_000;

export function MatchScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const user = useAuthUser();
  const { level: myLevel } = useLearningPreferences();
  const wsOnlineCount = useSocialPresenceStore((s) => s.onlineCount);

  const filters = useMatchFilters();
  const { change: changeFilters } = useMatchFiltersActions();
  const isFocused = useIsFocused();

  const [openFilter, setOpenFilter] = useState<MatchCondition | null>(null);
  const [searching, setSearching] = useState(false);
  const [partner, setPartner] = useState<ChatPartner | null>(null);
  const [busy, setBusy] = useState(false);

  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Socket, poll and join can all report the same match; only one opens it.
  const openedRoomRef = useRef<string | null>(null);

  const matchQuery = useQuery({
    queryKey: ["socialMatch"],
    queryFn: fetchMatchStatus,
    refetchInterval: searching && !partner ? 650 : false,
    retry: 1,
  });
  const { query: roomsQuery, unreadCount } = useChatRooms();
  const peopleQuery = useQuery({
    queryKey: ["socialMatchPeople"],
    queryFn: fetchMatchPeople,
    enabled: isFocused,
    staleTime: 60_000,
    retry: 1,
  });
  const previewQuery = useQuery({
    // My city decides who is near me.
    queryKey: ["socialMatchPreview", filters, myLevel, user?.city],
    queryFn: () => previewMatch({ filters, myLevel }),
    enabled: isFocused,
    refetchInterval: ONLINE_REFRESH_MS,
    placeholderData: keepPreviousData,
    retry: 1,
  });
  const preview = previewQuery.data;
  const fitCount = preview?.fitIds.length ?? null;

  const enterMatchedRoom = useCallback(
    (room: ChatRoomSummary) => {
      if (openedRoomRef.current === room.id) return;
      openedRoomRef.current = room.id;
      setSearching(false);
      setBusy(false);
      setPartner(room.partner);
      void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
      void queryClient.invalidateQueries({ queryKey: ["socialLeaderboard"] });

      if (navTimerRef.current) clearTimeout(navTimerRef.current);
      navTimerRef.current = setTimeout(() => {
        setPartner(null);
        router.push({
          pathname: "/chat/[roomId]",
          params: { roomId: room.id },
        });
      }, OPEN_CHAT_DELAY_MS);
    },
    [queryClient],
  );

  useEffect(() => {
    return () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);

  useEffect(() => {
    return subscribeSocialEvents((event) => {
      if (event.type === "matched") {
        enterMatchedRoom(event.room);
      }
    });
  }, [enterMatchedRoom]);

  // Fallback for when the status poll hears about the match first.
  const polledRoom =
    matchQuery.data?.status === "matched" ? matchQuery.data.room : null;
  useEffect(() => {
    if (polledRoom) {
      enterMatchedRoom(polledRoom);
    }
  }, [enterMatchedRoom, polledRoom]);

  const isWaiting =
    !partner && (searching || matchQuery.data?.status === "waiting");
  const state: MatchState = partner
    ? "matched"
    : isWaiting
      ? "searching"
      : "idle";

  const onlineCount = Math.max(
    wsOnlineCount,
    roomsQuery.data?.onlineCount ?? 0,
    matchQuery.data?.onlineCount ?? 0,
    1,
  );

  async function cancelSearch() {
    setBusy(true);
    try {
      await leaveMatchQueue();
    } catch {
      // The server drops the learner from the queue on its own.
    } finally {
      setSearching(false);
      setBusy(false);
      void queryClient.invalidateQueries({ queryKey: ["socialMatch"] });
    }
  }

  async function startSearch(wanted: MatchFilters = filters) {
    setBusy(true);
    openedRoomRef.current = null;
    try {
      const res = await joinMatchQueue({
        filters: wanted,
        myLevel,
      });
      void queryClient.invalidateQueries({ queryKey: ["socialMatch"] });
      if (res.status === "matched" && res.room) {
        enterMatchedRoom(res.room);
      } else {
        setSearching(true);
        setBusy(false);
      }
    } catch {
      setBusy(false);
      showErrorToast(t("social.errors.matchFailed"));
    }
  }

  function applySuggestion(next: MatchFilters) {
    changeFilters(next);
    // The server still has the old filters of whoever is waiting.
    if (state === "searching") void startSearch(next);
  }

  // Until the filters just picked are checked, the old answer is still shown.
  const nobodyFits = fitCount === 0 && !previewQuery.isPlaceholderData;
  const canLoosen =
    nobodyFits &&
    state !== "matched" &&
    Object.keys(preview?.fitCountWithout ?? {}).length > 0;

  function getStatus() {
    if (state === "matched") {
      return t("social.match.statusMatched", { name: partner?.name ?? "" });
    }
    if (state === "searching") {
      return canLoosen
        ? t("social.match.statusWaiting")
        : t("social.match.statusSearching");
    }
    if (canLoosen) return t("social.match.statusNobody");
    if (nobodyFits) return t("social.match.statusEmpty");
    return fitCount
      ? t("social.match.statusFit", { count: fitCount })
      : t("social.match.statusIdle");
  }

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerClassName="w-full max-w-xl grow gap-3 self-center px-4 pb-3 pt-4"
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text
              role="heading"
              className="text-2xl font-black text-foreground"
            >
              {t("social.match.title")}
            </Text>
            <View className="flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full bg-success" />
              <Text className="text-[13px] font-bold text-success">
                {t("social.onlineCount", { count: onlineCount })}
              </Text>
            </View>
          </View>
          <ChatsButton
            count={unreadCount}
            onPress={() => router.push("/chats")}
          />
        </View>

        <View className="grow overflow-hidden rounded-[28px] border-2 border-outline bg-card">
          <MatchOrbit
            state={state}
            me={{
              name: user?.name ?? "",
              avatarUrl: user?.avatarUrl ?? null,
              look: user?.look ?? null,
            }}
            people={peopleQuery.data?.people ?? []}
            fitIds={preview?.fitIds ?? null}
            partner={partner}
          />

          <View className="items-center gap-2 px-4 pb-3.5">
            <Text
              testID="match-status"
              accessibilityLiveRegion="polite"
              className="text-center text-sm font-bold text-foreground"
            >
              {getStatus()}
            </Text>
            {partner?.city && (
              <View
                testID="match-partner-city"
                className="max-w-full rounded-full bg-success-container px-3.5 py-1.5"
              >
                <CityLabel
                  city={partner.city}
                  showDistance
                  className="text-[13px] font-extrabold text-success"
                />
              </View>
            )}
            {canLoosen && preview && (
              <MatchSuggestions
                filters={filters}
                fitCountWithout={preview.fitCountWithout}
                disabled={busy}
                onApply={applySuggestion}
              />
            )}
          </View>
        </View>

        <MatchFilterTiles
          filters={filters}
          disabled={state !== "idle"}
          onOpen={setOpenFilter}
        />
      </ScrollView>

      {/* Always in reach; the space below is for the tab bar's round button. */}
      <View className="w-full max-w-xl self-center px-4 pb-11">
        <Button
          testID="social-find-match"
          variant={state === "searching" ? "secondary" : "default"}
          disabled={busy || state === "matched"}
          onPress={() =>
            void (state === "searching" ? cancelSearch() : startSearch())
          }
          className={cn(
            "h-14 w-full sm:h-14",
            state === "matched" && "border-success bg-success opacity-100",
          )}
        >
          <Icon
            as={{ idle: Shuffle, searching: X, matched: Check }[state]}
            size={20}
            strokeWidth={2.5}
          />
          <Text>
            {
              {
                idle: t("social.match.start"),
                searching: t("social.match.cancel"),
                matched: t("social.match.opening"),
              }[state]
            }
          </Text>
        </Button>
      </View>
      <MatchFilterSheet
        openAt={openFilter}
        filters={filters}
        fitCount={fitCount}
        onClose={() => setOpenFilter(null)}
      />
    </ScreenContainer>
  );
}
