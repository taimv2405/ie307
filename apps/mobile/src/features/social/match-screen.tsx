import {
  type ChatPartner,
  type ChatRoomSummary,
  MATCH_LEVEL_FILTERS,
  type MatchLevelFilter,
} from "@ie307/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Check, MapPin, Shuffle, X } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { CityLabel } from "@/components/city-label";
import { CitySheet } from "@/components/city-sheet";
import { ScreenContainer } from "@/components/screen-container";
import { SegmentedControl } from "@/components/segmented-control";
import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";
import { toAppLanguage } from "@/lib/i18n";
import { useLearningPreferences } from "@/lib/learning/preferences";
import { getCityName } from "@/lib/location/cities";
import {
  fetchMatchStatus,
  joinMatchQueue,
  leaveMatchQueue,
} from "@/lib/social/social-api";
import {
  subscribeSocialEvents,
  useSocialPresenceStore,
} from "@/lib/social/social-ws";
import { cn } from "@/lib/utils";

import { ChatsButton } from "./components/chats-button";
import { MatchRadar, type MatchState } from "./components/match-radar";
import { useChatRooms } from "./use-chat-rooms";

/** Long enough to see who was found, and where they are. */
const OPEN_CHAT_DELAY_MS = 2200;

export function MatchScreen() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const user = useAuthUser();
  const { level: myLevel } = useLearningPreferences();
  const wsOnlineCount = useSocialPresenceStore((s) => s.onlineCount);

  const [filterLevel, setFilterLevel] = useState<MatchLevelFilter>("ANY");
  const [searching, setSearching] = useState(false);
  const [partner, setPartner] = useState<ChatPartner | null>(null);
  const [busy, setBusy] = useState(false);
  const [choosingCity, setChoosingCity] = useState(false);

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

  async function startSearch() {
    setBusy(true);
    openedRoomRef.current = null;
    try {
      const res = await joinMatchQueue({ filterLevel, myLevel });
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

  const status = {
    idle: t("social.match.statusIdle"),
    searching: t("social.match.statusSearching"),
    matched: t("social.match.statusMatched", { name: partner?.name ?? "" }),
  }[state];

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerClassName="w-full max-w-xl grow gap-4 self-center px-4 pb-28 pt-5"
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
            <Text className="text-[13px] font-semibold text-muted-foreground">
              {t("social.match.subtitle")}
            </Text>
          </View>
          <ChatsButton
            count={unreadCount}
            onPress={() => router.push("/chats")}
          />
        </View>

        <SegmentedControl
          label={t("social.match.levelLabel")}
          value={filterLevel}
          disabled={state !== "idle"}
          style={{ height: 48 }}
          options={MATCH_LEVEL_FILTERS.map((level) => ({
            value: level,
            label: level === "ANY" ? t("social.match.anyShort") : level,
            name: level === "ANY" ? t("social.match.anyLevel") : level,
          }))}
          onValueChange={setFilterLevel}
        />

        <View className="items-center gap-5 rounded-[28px] border-2 border-outline bg-card px-5 pb-5 pt-7">
          <View className="absolute right-3 top-3 z-10 flex-row items-center gap-1.5 rounded-full bg-success-container px-3 py-1.5">
            <View className="h-2 w-2 rounded-full bg-success" />
            <Text className="text-xs font-extrabold text-success">
              {t("social.onlineCount", { count: onlineCount })}
            </Text>
          </View>

          <MatchRadar
            state={state}
            me={{ name: user?.name ?? "", avatarUrl: user?.avatarUrl ?? null }}
            partner={partner}
          />

          <View className="items-center gap-2.5">
            <Text
              accessibilityLiveRegion="polite"
              className="text-center text-sm font-bold text-muted-foreground"
            >
              {status}
            </Text>
            <View className="h-10 justify-center">
              {partner ? (
                partner.city && (
                  <View
                    testID="match-partner-city"
                    className="rounded-full bg-success-container px-3.5 py-2"
                  >
                    <CityLabel
                      city={partner.city}
                      showDistance
                      className="text-[13px] font-extrabold text-success"
                    />
                  </View>
                )
              ) : (
                <Pressable
                  role="button"
                  testID="match-my-city"
                  aria-label={
                    user?.city
                      ? t("social.place.mine", {
                          place: getCityName(
                            user.city,
                            toAppLanguage(i18n.resolvedLanguage),
                          ).full,
                        })
                      : t("social.place.add")
                  }
                  disabled={state !== "idle"}
                  onPress={() => setChoosingCity(true)}
                  className="h-10 flex-row items-center gap-1.5 rounded-full bg-muted px-3.5 active:opacity-75"
                >
                  {user?.city ? (
                    <CityLabel
                      city={user.city}
                      className="text-[13px] font-bold text-foreground"
                    />
                  ) : (
                    <>
                      <Icon as={MapPin} size={14} className="text-primary" />
                      <Text className="text-[13px] font-bold text-primary">
                        {t("social.place.add")}
                      </Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>
          </View>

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
                  matched: t("social.match.found"),
                }[state]
              }
            </Text>
          </Button>
        </View>
      </ScrollView>
      <CitySheet
        visible={choosingCity}
        onClose={() => setChoosingCity(false)}
      />
    </ScreenContainer>
  );
}
