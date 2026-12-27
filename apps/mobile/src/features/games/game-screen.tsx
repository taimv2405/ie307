import type { GameState } from "@ie307/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackHandler, KeyboardAvoidingView } from "react-native";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { ScreenContainer } from "@/components/screen-container";
import { useAuthUser } from "@/lib/auth";
import { leaveGame } from "@/lib/games/games-api";
import { putGame, useRoomGames } from "@/lib/games/room-games";
import { useOpenRoom } from "@/lib/notifications/open-room";
import { fetchChatRoomDetail } from "@/lib/social/social-api";

import { GameHeader } from "./components/game-header";
import { GameResult } from "./components/game-result";
import { LeaveGameDialog } from "./components/leave-game-dialog";
import { HuntBoard } from "./hunt/hunt-board";
import { KarutaBoard } from "./karuta/karuta-board";
import { RallyBoard } from "./rally/rally-board";
import { ShiritoriBoard } from "./shiritori/shiritori-board";
import { StonesBoard } from "./stones/stones-board";

export function GameScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  return <Game key={roomId} roomId={roomId} />;
}

function backToChat(roomId: string) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace({ pathname: "/chat/[roomId]", params: { roomId } });
  }
}

function Game({ roomId }: { roomId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const me = useAuthUser();
  const myUserId = Number(me?.id ?? -1);
  useOpenRoom(roomId);

  const room = useQuery({
    queryKey: ["socialRoom", roomId],
    queryFn: () => fetchChatRoomDetail(roomId),
    retry: 1,
  });
  const games = useRoomGames(roomId);
  const game = games.data?.game ?? null;
  const partner = room.data?.room.partner;

  const [isLeaving, setIsLeaving] = useState(false);
  // Stays on screen while the next invitation is open.
  const [finished, setFinished] = useState<GameState | null>(null);
  if (game?.status === "finished" && finished?.id !== game.id) {
    setFinished(game);
  }
  const isPlaying = game?.status === "playing";

  useEffect(() => {
    if (!isPlaying) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        setIsLeaving(true);
        return true;
      },
    );
    return () => subscription.remove();
  }, [isPlaying]);

  // Opened from an old link, or after the invitation ran out.
  const hasNothing = games.isSuccess && !isPlaying && !finished;
  useEffect(() => {
    if (hasNothing) backToChat(roomId);
  }, [hasNothing, roomId]);

  function leave() {
    setIsLeaving(false);
    leaveGame(roomId).then(
      (next) => putGame(queryClient, next),
      // The game may have ended in the meantime.
      () => void games.refetch(),
    );
  }

  if (games.isLoadingError || room.isLoadingError) {
    return (
      <ScreenContainer edges={["top", "left", "right", "bottom"]}>
        <ErrorState
          title={t("sync.error.title")}
          body={t("sync.error.body")}
          retryLabel={t("sync.error.retry")}
          onRetry={() => {
            void games.refetch();
            void room.refetch();
          }}
        />
      </ScreenContainer>
    );
  }
  if (!me || !partner || !games.data || hasNothing) {
    return <LoadingState />;
  }

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <KeyboardAvoidingView
        behavior="padding"
        className="w-full max-w-xl flex-1 self-center"
      >
        {game && isPlaying ? (
          <>
            <GameHeader
              game={game}
              endsAt={games.data.endsAt}
              me={me}
              partner={partner}
              onLeave={() => setIsLeaving(true)}
            />
            {game.shiritori ? (
              <ShiritoriBoard
                key={game.id}
                game={game}
                state={game.shiritori}
                myUserId={myUserId}
                partnerName={partner.name}
              />
            ) : game.hunt ? (
              <HuntBoard
                key={game.id}
                game={game}
                state={game.hunt}
                endsAt={games.data.endsAt}
                myUserId={myUserId}
                partnerName={partner.name}
              />
            ) : game.karuta ? (
              <KarutaBoard
                key={game.id}
                game={game}
                state={game.karuta}
                myUserId={myUserId}
                partner={partner}
              />
            ) : game.stones ? (
              <StonesBoard
                key={game.id}
                game={game}
                state={game.stones}
                myUserId={myUserId}
                partnerName={partner.name}
              />
            ) : game.rally ? (
              <RallyBoard
                key={game.id}
                game={game}
                state={game.rally}
                endsAt={games.data.endsAt}
                myUserId={myUserId}
                partnerName={partner.name}
              />
            ) : null}
          </>
        ) : finished ? (
          <GameResult
            game={finished}
            invitation={game?.status === "invited" ? game : null}
            endsAt={games.data.endsAt}
            record={games.data.record}
            me={me}
            partner={partner}
            isChatOpen={room.data?.room.status === "active"}
            onBack={() => backToChat(roomId)}
          />
        ) : null}
      </KeyboardAvoidingView>
      {isLeaving && isPlaying && (
        <LeaveGameDialog onStay={() => setIsLeaving(false)} onLeave={leave} />
      )}
    </ScreenContainer>
  );
}
