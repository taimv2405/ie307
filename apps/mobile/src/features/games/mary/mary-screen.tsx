import type { ChatPartner, MaryPlaceId } from "@ie307/contracts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { NavigationBar } from "expo-navigation-bar";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ArrowLeft, EllipsisVertical } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackHandler, Pressable, StyleSheet, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { CallerBadge } from "@/components/mary/caller-badge";
import { CallerPicture } from "@/components/mary/caller-picture";
import { MaryInviteCard } from "@/components/mary/mary-invite-card";
import { NightSky } from "@/components/mary/night-sky";
import { NightTheme } from "@/components/mary/night-theme";
import { TimeLeft } from "@/components/mary/time-left";
import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { type AuthUser, useAuthUser } from "@/lib/auth";
import { useRoomGames } from "@/lib/games/room-games";
import { closeLook, leaveMary, markMarySeen } from "@/lib/mary/mary-api";
import { type MaryEntry, putMary, useRoomMary } from "@/lib/mary/mary-games";
import { useMarySettings } from "@/lib/mary/mary-settings";
import {
  getRinging,
  getStage,
  getUnseenRecord,
  pickUp,
  useMaryCalls,
} from "@/lib/mary/mary-stage";
import { useOpenRoom } from "@/lib/notifications/open-room";
import { fetchChatRoomDetail } from "@/lib/social/social-api";
import { cn } from "@/lib/utils";

import { BehindPanel } from "./behind-panel";
import { ListeningPanel } from "./listening-panel";
import { LookRoom } from "./look-room";
import { MenuSheet } from "./menu-sheet";
import { NightButton } from "./night-button";
import { DistanceText, NightMap } from "./night-map";
import { OverPanel } from "./over-panel";
import { PlaceSheet } from "./place-sheet";
import { PlacingPanel } from "./placing-panel";
import { RevealPanel } from "./reveal-panel";
import { Scare } from "./scare";
import { WhisperStage } from "./whisper-stage";
import { LeaveGameDialog } from "../components/leave-game-dialog";

export function MaryScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const haunting = useMarySettings((s) => s.haunting);
  const isFocused = useIsFocused();
  return isFocused ? (
    <MaryRoom key={roomId} roomId={roomId} />
  ) : (
    <NightTheme haunting={haunting} className="flex-1 bg-background">
      <NightSky haunting={haunting} />
    </NightTheme>
  );
}

function backToChat(roomId: string) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace({ pathname: "/chat/[roomId]", params: { roomId } });
  }
}

function MaryRoom({ roomId }: { roomId: string }) {
  const { t } = useTranslation();
  const me = useAuthUser();
  const haunting = useMarySettings((s) => s.haunting);
  useOpenRoom(roomId);
  const { entry, query } = useRoomMary(roomId);
  const room = useQuery({
    queryKey: ["socialRoom", roomId],
    queryFn: () => fetchChatRoomDetail(roomId),
    retry: 1,
  });
  const partner = room.data?.room.partner;
  const hasNothing = query.isFetchedAfterMount && query.isSuccess && !entry;

  useEffect(() => {
    if (hasNothing) backToChat(roomId);
  }, [hasNothing, roomId]);

  const isBroken = room.isError || (query.isError && !entry);

  return (
    <NightTheme
      haunting={entry?.game.me.haunting ?? haunting}
      className="flex-1 bg-background"
    >
      <StatusBar style="light" />
      <NavigationBar style="light" />
      {entry && partner && me ? (
        <Game
          key={entry.game.id}
          entry={entry}
          me={me}
          partner={partner}
          isChatOpen={room.data?.room.status === "active"}
        />
      ) : (
        <SafeAreaView style={{ flex: 1 }}>
          <NightSky haunting={haunting} />
          {isBroken ? (
            <ErrorState
              title={t("sync.error.title")}
              body={t("sync.error.body")}
              retryLabel={t("sync.error.retry")}
              onRetry={() => {
                void room.refetch();
                void query.refetch();
              }}
            />
          ) : (
            <LoadingState />
          )}
        </SafeAreaView>
      )}
    </NightTheme>
  );
}

type GameProps = {
  entry: MaryEntry;
  me: AuthUser;
  partner: ChatPartner;
  isChatOpen: boolean;
};

type Finale = "found" | "scare" | null;

function Game({ entry, me, partner, isChatOpen }: GameProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { game, endsAt, lookEndsAt } = entry;
  const { roomId } = game;
  const pickedUp = useMaryCalls((s) => s.pickedUp);
  const stage = getStage(game, pickedUp);
  const record = getUnseenRecord(game);
  const games = useRoomGames(roomId);

  const [placing, setPlacing] = useState<{
    round: number;
    id: MaryPlaceId;
  } | null>(null);
  const [picked, setPicked] = useState<{
    round: number;
    id: MaryPlaceId;
  } | null>(null);
  const [home, setHome] = useState<{ key: string; isMine: boolean } | null>(
    null,
  );
  const [openPlace, setOpenPlace] = useState<MaryPlaceId | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [finale, setFinale] = useState<Finale>(null);
  const [look, setLook] = useState<{ angle: number; endsAt: number } | null>(
    null,
  );
  const [hasLooked, setHasLooked] = useState(false);
  const [isScared, setIsScared] = useState(false);

  const angle = game.me.look?.angle ?? null;
  const isSearching = stage === "searching" && !hasLooked;
  if (isSearching && angle !== null && lookEndsAt && !look) {
    setLook({ angle, endsAt: lookEndsAt });
  }

  const placingId =
    stage === "placing" && placing?.round === game.round ? placing.id : null;
  const selectedId = picked?.round === game.round ? picked.id : null;
  const homeKey = `${game.round}:${stage}`;
  const isMyHome = home?.key === homeKey ? home.isMine : stage !== "placing";
  const shown = isMyHome ? game.me : game.partner;

  const isCaughtNow =
    game.me.isCaught && !game.me.hasSeenEnd && game.endReason !== "left";
  const needsScare = isCaughtNow && !isScared && !look;

  const seen = useMutation({
    mutationFn: (isEnd: boolean) =>
      markMarySeen(
        { ...game, round: isEnd ? game.round : (record?.round ?? game.round) },
        isEnd,
      ),
    onSuccess: putMary,
    onError: (_error, isEnd) => {
      if (!isEnd) showErrorToast(t("games.errors.action"));
    },
  });
  const { mutate: markSeen } = seen;
  const canMarkEnd = stage === "over" && !game.me.hasSeenEnd && !needsScare;
  useEffect(() => {
    if (canMarkEnd) markSeen(true);
  }, [canMarkEnd, markSeen]);

  useEffect(() => {
    if (!placingId && !look) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (!look) setPlacing(null);
        return true;
      },
    );
    return () => subscription.remove();
  }, [look, placingId]);

  function finishLook(heading: number | null) {
    setHasLooked(true);
    closeLook(game, heading).then(putMary, () => {
      if (heading !== null) setFinale("scare");
    });
  }

  function leave() {
    setIsLeaving(false);
    leaveMary(roomId).then(putMary, () =>
      showErrorToast(t("games.errors.action")),
    );
  }

  if (finale === "scare" || needsScare) {
    return (
      <Scare
        key="scare"
        haunting={game.me.haunting}
        onEnd={() => {
          setIsScared(true);
          setFinale(null);
          setLook(null);
        }}
      />
    );
  }
  if (look) {
    return (
      <LookRoom
        haunting={game.me.haunting}
        angle={look.angle}
        endsAt={look.endsAt}
        onFound={(heading) => {
          setFinale("found");
          finishLook(heading);
        }}
        onLeaveRoom={() => {
          setFinale(null);
          setLook(null);
        }}
        onTimeUp={() => {
          finishLook(null);
          setFinale("scare");
        }}
      />
    );
  }

  const ringing = getRinging(game);
  const names = { mine: t("social.chat.you"), theirs: partner.name };
  const map = (
    <NightMap
      key={isMyHome ? "mine" : "theirs"}
      map={shown.map}
      distance={shown.distance}
      haunting={shown.haunting}
      calls={shown.calls}
      candidateIds={
        isMyHome && stage === "listening"
          ? game.me.call?.candidateIds
          : !isMyHome && stage === "placing"
            ? (game.me.hand ?? undefined)
            : undefined
      }
      selectedId={isMyHome && stage !== "over" ? selectedId : null}
      showsAllNames={game.status === "finished"}
      label={t(isMyHome ? "mary.map.mine" : "mary.map.theirs", {
        name: partner.name,
      })}
      onPressPlace={(id) => {
        if (isMyHome && game.me.call?.candidateIds.includes(id)) {
          setPicked({ round: game.round, id });
        } else if (!isMyHome && game.me.hand?.includes(id)) {
          setPlacing({ round: game.round, id });
        } else {
          setOpenPlace(id);
        }
      }}
    />
  );
  const homes = (
    <View role="tablist" className="flex-row gap-2">
      {[
        { isMine: true, side: game.me, name: names.mine },
        { isMine: false, side: game.partner, name: names.theirs },
      ].map(({ isMine, side, name }) => (
        <Pressable
          key={side.id}
          role="tab"
          testID={isMine ? "mary-home-mine" : "mary-home-theirs"}
          aria-selected={isMyHome === isMine}
          onPress={() => setHome({ key: homeKey, isMine })}
          className={cn(
            "min-w-0 flex-1 flex-row items-center gap-2 rounded-2xl border px-3 py-2 active:opacity-70",
            isMyHome === isMine
              ? "border-white/25 bg-white/15"
              : "border-transparent bg-white/5",
          )}
        >
          <CallerBadge haunting={side.haunting} size={32} />
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              className="text-[13px] font-extrabold leading-[18px]"
            >
              {isMine
                ? t("mary.map.myHome")
                : t("mary.map.theirHome", { name })}
            </Text>
            <DistanceText
              distance={side.distance}
              className={cn(
                "text-xs font-bold leading-4",
                side.distance <= 1
                  ? "text-destructive"
                  : "text-muted-foreground",
              )}
            />
          </View>
          <Text
            testID={isMine ? "mary-score-mine" : "mary-score-theirs"}
            aria-label={t("mary.over.score", { count: side.score })}
            maxFontSizeMultiplier={1.2}
            className="text-base font-black text-warm"
          >
            {side.score}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={StyleSheet.absoluteFill}>
      <NightSky
        haunting={game.me.haunting}
        hasMoon={stage !== "over" && !placingId}
      />
      <View
        style={{
          flex: 1,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
      >
        <View className="w-full max-w-xl flex-1 self-center">
          {placingId ? (
            <WhisperStage
              key={placingId}
              game={game}
              placeId={placingId}
              partnerName={partner.name}
              endsAt={endsAt}
              onBack={() => setPlacing(null)}
            />
          ) : (
            <>
              <View className="flex-row items-center gap-1 px-2 pt-1">
                <Pressable
                  role="button"
                  testID="mary-back"
                  aria-label={t("games.result.back")}
                  onPress={() => backToChat(roomId)}
                  className="h-11 w-11 items-center justify-center rounded-full active:bg-white/10"
                >
                  <Icon as={ArrowLeft} size={22} />
                </Pressable>
                <View className="min-w-0 flex-1">
                  <Text
                    role="heading"
                    numberOfLines={1}
                    className="text-base font-black leading-6"
                  >
                    {t("mary.name")}
                  </Text>
                  {game.status === "playing" && (
                    <View className="flex-row items-center gap-2">
                      <Text
                        testID="mary-round"
                        className="text-xs font-bold leading-4 text-muted-foreground"
                      >
                        {t("mary.round", { round: game.round })}
                      </Text>
                      <TimeLeft
                        endsAt={endsAt ?? lookEndsAt}
                        className="text-xs leading-4 text-warm"
                      />
                    </View>
                  )}
                </View>
                {game.status === "playing" && (
                  <Pressable
                    role="button"
                    testID="mary-menu"
                    aria-label={t("mary.menu.title")}
                    onPress={() => setIsMenuOpen(true)}
                    className="h-11 w-11 items-center justify-center rounded-full bg-white/10 active:opacity-70"
                  >
                    <Icon as={EllipsisVertical} size={20} />
                  </Pressable>
                )}
              </View>

              {stage === "invited" ? (
                <View className="flex-1 justify-end gap-6 px-4 pb-6">
                  <View className="flex-1 items-center justify-center">
                    <CallerPicture haunting={game.me.haunting} height={300} />
                  </View>
                  <MaryInviteCard
                    entry={entry}
                    partnerName={partner.name}
                    onGone={() => backToChat(roomId)}
                  />
                </View>
              ) : stage === "over" ? (
                <OverPanel
                  game={game}
                  me={me}
                  partner={partner}
                  record={games.data?.record}
                  canPlayAgain={isChatOpen}
                  map={
                    game.me.map.length > 0 && (
                      <View className="gap-3">
                        {homes}
                        <View className="h-[420px]">{map}</View>
                      </View>
                    )
                  }
                  onBack={() => backToChat(roomId)}
                />
              ) : (
                <>
                  <View className="px-4 pt-2">{homes}</View>
                  <View className="min-h-[180px] flex-1">{map}</View>
                  <View className="rounded-t-[30px] border-t border-white/10 bg-card/90 px-4 pb-3 pt-4">
                    {stage === "listening" && game.me.call ? (
                      <ListeningPanel
                        key={game.round}
                        game={game}
                        call={game.me.call}
                        selectedId={selectedId}
                        onSelect={(id) => setPicked({ round: game.round, id })}
                      />
                    ) : stage === "behind" ? (
                      <BehindPanel game={game} />
                    ) : stage === "reveal" && record ? (
                      <RevealPanel
                        key={record.round}
                        game={game}
                        record={record}
                        partnerName={partner.name}
                        isBusy={seen.isPending}
                        onContinue={
                          game.status === "finished" ||
                          game.phase === "result" ||
                          record.round < game.round
                            ? () => markSeen(false)
                            : null
                        }
                      />
                    ) : stage === "placing" && game.me.hand ? (
                      <PlacingPanel
                        game={game}
                        hand={game.me.hand}
                        partnerName={partner.name}
                        onChoose={(id) => setPlacing({ round: game.round, id })}
                      />
                    ) : stage === "ringing" && ringing ? (
                      <NightButton
                        testID="mary-pick-up"
                        label={t(`mary.call.pickUp.${game.me.haunting}`)}
                        onPress={() => pickUp(ringing.key)}
                      />
                    ) : (
                      <View
                        testID="mary-waiting"
                        accessibilityLiveRegion="polite"
                        className="gap-1 py-2"
                      >
                        <Text className="text-center text-lg font-black leading-6">
                          {t(
                            game.phase === "result"
                              ? "mary.waiting.nextRound"
                              : game.phase === "looking"
                                ? "mary.waiting.looking"
                                : "mary.waiting.placing",
                            { name: partner.name },
                          )}
                        </Text>
                        <Text className="text-center text-[13px] leading-[18px] text-muted-foreground">
                          {t(`mary.waiting.${game.pace}`)}
                        </Text>
                      </View>
                    )}
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </View>
      {openPlace && (
        <PlaceSheet
          placeId={openPlace}
          haunting={shown.haunting}
          isNamed={
            game.status === "finished" ||
            !isMyHome ||
            shown.map.some(({ places }) =>
              places.some(({ id, isKnown }) => id === openPlace && isKnown),
            )
          }
          onClose={() => setOpenPlace(null)}
        />
      )}
      {isMenuOpen && game.status === "playing" && (
        <MenuSheet
          game={game}
          onClose={() => setIsMenuOpen(false)}
          onLeave={() => {
            setIsMenuOpen(false);
            setIsLeaving(true);
          }}
        />
      )}
      {isLeaving && game.status === "playing" && (
        <LeaveGameDialog onStay={() => setIsLeaving(false)} onLeave={leave} />
      )}
    </View>
  );
}
