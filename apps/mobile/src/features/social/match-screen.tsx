import {
  type ChatPartner,
  type ChatRoomSummary,
  type CountryCode,
  isMatchConditionSet,
  MATCH_CONDITIONS,
  type MatchCondition,
  type MatchFilters,
  type MatchStatusResponse,
  STRICT_MATCH_MS,
} from "@ie307/contracts";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { router, useFocusEffect } from "expo-router";
import { useIsFocused } from "expo-router/react-navigation";
import { Check, Shuffle, X } from "lucide-react-native";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { CityLabel } from "@/components/city-label";
import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";
import {
  useOpenMatchScreen,
  useOpenRoomId,
} from "@/lib/notifications/open-room";
import {
  useMatchFilters,
  useMatchFiltersActions,
} from "@/lib/social/match-filters";
import { putRoom } from "@/lib/social/room-cache";
import {
  answerMatchOffer,
  fetchMatchStatus,
  joinMatchQueue,
  leaveMatchQueue,
  previewMatch,
} from "@/lib/social/social-api";
import {
  subscribeSocialEvents,
  useSocialPresenceStore,
} from "@/lib/social/social-ws";
import { useFriends } from "@/lib/social/use-friends";
import { cn } from "@/lib/utils";

import { MatchFilterChips } from "./components/match-filter-chips";
import { MatchFilterSheet } from "./components/match-filter-sheet";
import { MatchHeader } from "./components/match-header";
import { MatchOfferCard } from "./components/match-offer-card";
import { MatchPlacePicker } from "./components/match-place-picker";
import { MatchSuggestions } from "./components/match-suggestions";
import { SearchClock } from "./components/search-clock";
import { useChatRooms } from "./use-chat-rooms";
import { type MatchState, MatchWorld } from "./world/match-world";
import { PANEL_OVERLAP, toMatchPlace } from "./world/views";

/** Long enough to fly to whoever was found, and see where they are. */
const OPEN_CHAT_DELAY_MS = 2800;
/** Shorter for someone the learner has just looked at and agreed to. */
const OPEN_AGREED_CHAT_DELAY_MS = 900;
/** Learners come and go, so who fits is asked again this often. */
const ONLINE_REFRESH_MS = 10_000;
/** A match arrives on its own, so this is mostly for offers. */
const SEARCH_REFRESH_MS = 2_000;
const REJOIN_DELAY_MS = 1_000;
/** Enough for a lively globe that still turns smoothly. */
const MAX_SHOWN_FRIENDS = 40;

const BUTTON_ICONS = {
  idle: Shuffle,
  searching: X,
  offer: Check,
  matched: Check,
} as const;

export function MatchScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const user = useAuthUser();
  const wsOnlineCount = useSocialPresenceStore((s) => s.onlineCount);
  const isConnected = useSocialPresenceStore((s) => s.connected);

  const filters = useMatchFilters();
  const { change: changeFilters, reset: resetFilters } =
    useMatchFiltersActions();
  const isFocused = useIsFocused();
  useOpenMatchScreen();
  const openRoomId = useOpenRoomId();

  const [openFilter, setOpenFilter] = useState<MatchCondition | null>(null);
  const [isPickingPlace, setIsPickingPlace] = useState(false);
  const [searching, setSearching] = useState(false);
  const [matchedRoom, setMatchedRoom] = useState<ChatRoomSummary | null>(null);
  const [busy, setBusy] = useState(false);

  // Socket, poll and join can all report the same match; only one opens it.
  const openedRoomRef = useRef<string | null>(null);
  const hasAgreedRef = useRef(false);
  const partner = matchedRoom?.partner ?? null;

  const matchQuery = useQuery({
    queryKey: ["socialMatch"],
    queryFn: fetchMatchStatus,
    refetchInterval: ({ state: { data } }) =>
      (searching || data?.status === "waiting") && !matchedRoom
        ? SEARCH_REFRESH_MS
        : false,
    retry: 1,
  });
  const { query: roomsQuery, unreadCount } = useChatRooms();
  const { data: friendLists } = useFriends();
  const previewQuery = useQuery({
    // My city decides who is near me.
    queryKey: ["socialMatchPreview", filters, user?.city],
    queryFn: () => previewMatch({ filters }),
    enabled: isFocused,
    refetchInterval: ONLINE_REFRESH_MS,
    placeholderData: keepPreviousData,
    retry: 1,
  });
  const preview = previewQuery.data;
  const fitCount = preview?.fitCount ?? null;
  const countries = preview?.countries ?? [];

  const friends = (friendLists?.friends ?? [])
    .filter(({ city }) => city !== null)
    .slice(0, MAX_SHOWN_FRIENDS);
  const requestCount = friendLists?.requests.length ?? 0;
  const hasFilters = MATCH_CONDITIONS.some((condition) =>
    isMatchConditionSet(filters, condition),
  );

  const showMatch = useCallback(
    (room: ChatRoomSummary) => {
      if (openedRoomRef.current === room.id) return;
      openedRoomRef.current = room.id;
      setSearching(false);
      setMatchedRoom(room);
      putRoom(queryClient, room);
    },
    [queryClient],
  );

  // The search goes on while they use the rest of the app, which the chat must
  // not interrupt. Until they are back here, a banner leads to it.
  useEffect(() => {
    if (!matchedRoom || !isFocused) return;
    const timer = setTimeout(
      () => {
        setMatchedRoom(null);
        router.push({
          pathname: "/chat/[roomId]",
          params: { roomId: matchedRoom.id },
        });
      },
      hasAgreedRef.current ? OPEN_AGREED_CHAT_DELAY_MS : OPEN_CHAT_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [isFocused, matchedRoom]);

  if (matchedRoom && openRoomId === matchedRoom.id) setMatchedRoom(null);

  useEffect(() => {
    return subscribeSocialEvents((event) => {
      if (event.type === "matched") showMatch(event.room);
    });
  }, [showMatch]);

  // Fallback for when the status poll hears about the match first.
  const polledRoom =
    matchQuery.data?.status === "matched" ? matchQuery.data.room : null;
  useEffect(() => {
    if (polledRoom) showMatch(polledRoom);
  }, [polledRoom, showMatch]);

  const isWaiting =
    !partner && (searching || matchQuery.data?.status === "waiting");
  const offer = isWaiting ? matchQuery.data?.offer : undefined;
  const state: MatchState = partner
    ? "matched"
    : offer
      ? "offer"
      : isWaiting
        ? "searching"
        : "idle";
  const shownPartner = partner ?? offer?.partner ?? null;

  const onlineCount = Math.max(
    wsOnlineCount,
    roomsQuery.data?.onlineCount ?? 0,
    matchQuery.data?.onlineCount ?? 0,
    1,
  );

  async function saveStatus(status: MatchStatusResponse) {
    // A poll that was already on its way still has the old one.
    await queryClient.cancelQueries({ queryKey: ["socialMatch"] });
    queryClient.setQueryData(["socialMatch"], status);
  }

  async function join(wanted: MatchFilters) {
    const status = await joinMatchQueue({ filters: wanted });
    await saveStatus(status);
    if (status.status === "matched" && status.room) showMatch(status.room);
    else setSearching(true);
  }

  async function startSearch(wanted: MatchFilters = filters) {
    setBusy(true);
    setIsPickingPlace(false);
    openedRoomRef.current = null;
    hasAgreedRef.current = false;
    try {
      await join(wanted);
    } catch {
      showErrorToast(t("social.errors.matchFailed"));
      void queryClient.invalidateQueries({ queryKey: ["socialMatch"] });
    }
    setBusy(false);
  }

  // The server ends a search when the connection is lost.
  const searchAgain = useEffectEvent(async () => {
    if (busy) return;
    try {
      await join(filters);
    } catch {
      // Tried again below.
    }
  });
  const wasDropped =
    searching && !matchedRoom && matchQuery.data?.status === "idle";
  useEffect(() => {
    if (!wasDropped) return;
    const timer = setInterval(() => void searchAgain(), REJOIN_DELAY_MS);
    return () => clearInterval(timer);
  }, [wasDropped]);

  async function cancelSearch() {
    setBusy(true);
    try {
      await saveStatus(await leaveMatchQueue());
    } catch {
      // The server drops the learner from the queue on its own.
      void queryClient.invalidateQueries({ queryKey: ["socialMatch"] });
    }
    setSearching(false);
    setBusy(false);
  }

  async function answerOffer(accept: boolean) {
    if (!offer) return;
    setBusy(true);
    hasAgreedRef.current = accept;
    try {
      const status = await answerMatchOffer({
        partnerId: offer.partner.id,
        accept,
      });
      await saveStatus(status);
      if (status.status === "matched" && status.room) {
        showMatch(status.room);
      } else if (accept && !status.offer) {
        showErrorToast(
          t("social.match.offer.gone", { name: offer.partner.name }),
        );
      }
    } catch {
      showErrorToast(t("social.errors.matchFailed"));
    }
    setBusy(false);
  }

  function applySuggestion(next: MatchFilters) {
    changeFilters(next);
    // The server still has the old filters of whoever is waiting.
    if (state === "searching") void startSearch(next);
  }

  const waitedMs = matchQuery.data?.waitedMs ?? 0;
  /** From then on the server also asks about people who nearly fit. */
  const isWidened = hasFilters && waitedMs >= STRICT_MATCH_MS;
  const othersSearching = Math.max(0, (matchQuery.data?.waitingCount ?? 1) - 1);
  const searchingCount = preview?.searchingCount ?? 0;

  // Until the filters just picked are checked, the old answer is still shown.
  const nobodyFits = fitCount === 0 && !previewQuery.isPlaceholderData;
  const canLoosen =
    nobodyFits &&
    (state === "idle" || state === "searching") &&
    Object.keys(preview?.fitCountWithout ?? {}).length > 0;

  function openFilterAt(condition: MatchCondition) {
    // The map shows each place right away, so that one stays next to it.
    if (condition === "place") setIsPickingPlace(true);
    else setOpenFilter(condition);
  }

  function getStatus() {
    if (state === "matched") return t("social.match.statusMatched");
    if (offer) {
      const { name } = offer.partner;
      return offer.confirmed
        ? t("social.match.statusOfferSent", { name })
        : t("social.match.statusOffer", { name });
    }
    if (state === "searching") {
      if (!isConnected) return t("social.match.statusOffline");
      if (canLoosen) return t("social.match.statusWaiting");
      return isWidened
        ? t("social.match.statusWidened")
        : t("social.match.statusSearching");
    }
    if (canLoosen) return t("social.match.statusNobody");
    if (nobodyFits) return t("social.match.statusEmpty");
    if (searchingCount > 0) {
      return t("social.match.statusFit", { count: searchingCount });
    }
    return fitCount
      ? t("social.match.statusOnline", { count: fitCount })
      : t("social.match.statusIdle");
  }

  function getHint() {
    if (state === "searching") {
      return othersSearching > 0
        ? t("social.match.hintOthers", { count: othersSearching })
        : t("social.match.hintSearch");
    }
    if (nobodyFits) return t("social.match.hintEmpty");
    if (fitCount && searchingCount === 0) return t("social.match.hintOnline");
    if (filters.place !== "anywhere") return t("social.match.map.hintPlace");
    return friendLists?.friends.length === 0
      ? t("social.match.map.hintNoFriends")
      : t("social.match.map.hintGlobe");
  }

  const isChoosing = isPickingPlace && state === "idle";
  const stopChoosing = () => setIsPickingPlace(false);
  useFocusEffect(useCallback(() => () => setIsPickingPlace(false), []));
  useEffect(() => {
    if (!isChoosing || Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        setIsPickingPlace(false);
        return true;
      },
    );
    return () => subscription.remove();
  }, [isChoosing]);

  function pressWorld(country: CountryCode | null) {
    if (isChoosing) {
      stopChoosing();
    } else if (country) {
      changeFilters({ place: toMatchPlace(country, user?.city ?? null) });
    }
  }

  return (
    <View className="flex-1 bg-background">
      {isChoosing && (
        // On a wide screen there is also room beside the panel.
        <Pressable
          accessible={false}
          aria-hidden
          focusable={false}
          onPress={stopChoosing}
          style={StyleSheet.absoluteFill}
        />
      )}
      <MatchWorld
        state={state}
        me={{
          name: user?.name ?? "",
          avatarUrl: user?.avatarUrl ?? null,
          look: user?.look ?? null,
          city: user?.city ?? null,
        }}
        friends={friends}
        fitIds={preview?.friendIds ?? null}
        partner={shownPartner}
        place={filters.place}
        onPress={pressWorld}
      />
      <MatchHeader
        onlineCount={onlineCount}
        unreadCount={unreadCount}
        requestCount={requestCount}
        onShowGlobe={
          state === "idle" && filters.place !== "anywhere"
            ? () => changeFilters({ place: "anywhere" })
            : undefined
        }
        onOpenChats={() => router.push("/chats")}
      />

      <View
        className="w-full max-w-xl shrink-0 self-center rounded-t-[28px] border-t-2 border-outline bg-card"
        style={{ marginTop: -PANEL_OVERLAP, maxHeight: "70%" }}
      >
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 1 }}
          contentContainerClassName="gap-3 px-4 pb-3 pt-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-start gap-2">
            <View className="min-w-0 flex-1 gap-0.5">
              <View className="flex-row items-center gap-1.5">
                {state === "matched" && (
                  <Icon
                    as={Check}
                    size={18}
                    strokeWidth={3}
                    className="text-success"
                  />
                )}
                <Text
                  testID="match-status"
                  accessibilityLiveRegion="polite"
                  className={cn(
                    "shrink",
                    state === "matched"
                      ? "text-sm font-extrabold text-success"
                      : canLoosen
                        ? "text-sm font-bold"
                        : "text-[17px] font-black leading-6",
                  )}
                >
                  {isChoosing
                    ? t("social.match.filters.place.title")
                    : getStatus()}
                </Text>
              </View>
              {!shownPartner && !isChoosing && !canLoosen && (
                <Text
                  testID="match-hint"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  {getHint()}
                </Text>
              )}
            </View>
            {isWaiting && (
              <SearchClock startedAt={matchQuery.dataUpdatedAt - waitedMs} />
            )}
            {state === "offer" && (
              <Pressable
                role="button"
                testID="match-offer-cancel"
                aria-label={t("social.match.cancel")}
                disabled={busy}
                onPress={() => void cancelSearch()}
                className="h-11 w-11 items-center justify-center rounded-full bg-secondary active:opacity-75"
              >
                <Icon as={X} size={20} strokeWidth={2.5} />
              </Pressable>
            )}
            {state === "idle" && !isChoosing && hasFilters && (
              <Pressable
                role="button"
                testID="match-reset"
                hitSlop={10}
                onPress={resetFilters}
                className="py-0.5 active:opacity-75"
              >
                <Text className="text-sm font-extrabold text-primary">
                  {t("social.match.filters.reset")}
                </Text>
              </Pressable>
            )}
          </View>

          {shownPartner && (
            <PartnerSummary
              partner={shownPartner}
              isMatched={state === "matched"}
            />
          )}
          {canLoosen && !isChoosing && preview && (
            <MatchSuggestions
              filters={filters}
              fitCountWithout={preview.fitCountWithout}
              disabled={busy}
              onApply={applySuggestion}
            />
          )}
          {offer ? (
            <MatchOfferCard offer={offer} filters={filters} />
          ) : isChoosing ? (
            <MatchPlacePicker value={filters.place} countries={countries} />
          ) : (
            state !== "matched" && (
              <MatchFilterChips
                filters={filters}
                disabled={state !== "idle"}
                onOpen={openFilterAt}
              />
            )
          )}
        </ScrollView>

        {/* The space below is for the tab bar's round button. */}
        <View className="px-4 pb-11">
          {offer ? (
            <View className="flex-row gap-3">
              <Button
                testID="match-offer-decline"
                variant="secondary"
                disabled={busy}
                onPress={() => void answerOffer(false)}
                className="h-14 flex-1 px-2 sm:h-14"
              >
                <Text numberOfLines={1}>{t("social.match.offer.decline")}</Text>
              </Button>
              {!offer.confirmed && (
                <Button
                  testID="match-offer-accept"
                  disabled={busy}
                  onPress={() => void answerOffer(true)}
                  className="h-14 flex-1 px-2 sm:h-14"
                >
                  <Icon as={Check} size={20} strokeWidth={2.5} />
                  <Text numberOfLines={1}>
                    {t("social.match.offer.accept")}
                  </Text>
                </Button>
              )}
            </View>
          ) : isChoosing ? (
            <Button
              testID="match-place-done"
              variant={fitCount === 0 ? "secondary" : "default"}
              onPress={stopChoosing}
              className="h-14 w-full sm:h-14"
            >
              <Text accessibilityLiveRegion="polite">
                {fitCount === null
                  ? t("social.match.filters.done")
                  : fitCount === 0
                    ? t("social.match.filters.showNobody")
                    : t("social.match.filters.show", { count: fitCount })}
              </Text>
            </Button>
          ) : (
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
              <Icon as={BUTTON_ICONS[state]} size={20} strokeWidth={2.5} />
              <Text>
                {state === "matched"
                  ? t("social.match.opening")
                  : state === "searching"
                    ? t("social.match.cancel")
                    : t("social.match.start")}
              </Text>
            </Button>
          )}
        </View>
      </View>

      <MatchFilterSheet
        openAt={openFilter}
        filters={filters}
        countries={countries}
        fitCount={fitCount}
        onClose={() => setOpenFilter(null)}
      />
    </View>
  );
}

type PartnerSummaryProps = {
  partner: ChatPartner;
  isMatched: boolean;
};

function PartnerSummary({ partner, isMatched }: PartnerSummaryProps) {
  return (
    <View className="gap-1.5">
      {isMatched && (
        <Text
          testID="match-partner-name"
          numberOfLines={1}
          className="text-2xl font-black"
        >
          {partner.name}
        </Text>
      )}
      <View className="max-w-full flex-row flex-wrap items-center gap-2">
        <View
          testID="match-partner-level"
          className="rounded-full bg-primary-container px-3 py-1.5"
        >
          <Text className="text-[13px] font-extrabold text-primary-container-foreground">
            {partner.level}
          </Text>
        </View>
        {partner.city && (
          <View testID="match-partner-city" className="min-w-0 shrink">
            <CityLabel city={partner.city} showDistance />
          </View>
        )}
      </View>
    </View>
  );
}
