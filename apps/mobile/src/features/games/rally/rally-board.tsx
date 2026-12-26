import type {
  GameState,
  RallyActRequest,
  RallyHitRequest,
  RallyState,
} from "@ie307/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { showErrorToast } from "@/components/toast";
import { ApiError } from "@/lib/api";
import { actInRally, hitInRally, nextInRally } from "@/lib/games/games-api";
import { putGame } from "@/lib/games/room-games";

import { Ball } from "./ball";
import { ActView, AttachView, RevealView, WaitView } from "./phase-views";
import { PieceShelf } from "./piece-shelf";

type RallyBoardProps = {
  game: GameState;
  state: RallyState;
  endsAt: number | null;
  myUserId: number;
  partnerName: string;
};

export function RallyBoard({
  game,
  state,
  endsAt,
  myUserId,
  partnerName,
}: RallyBoardProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [width, setWidth] = useState(0);
  const { roomId } = game;
  const { turn, phase } = state;
  const isMine = state.activeId === myUserId;

  const callbacks = {
    onSuccess: (next: GameState) => putGame(queryClient, next),
    onError: (error: Error) => {
      void queryClient.invalidateQueries({ queryKey: ["roomGames", roomId] });
      if (!(error instanceof ApiError && error.status === 409)) {
        showErrorToast(t("games.errors.action"));
      }
    },
  };
  const act = useMutation({
    mutationFn: (request: RallyActRequest) => actInRally(roomId, request),
    ...callbacks,
  });
  const hit = useMutation({
    mutationFn: (request: RallyHitRequest) => hitInRally(roomId, request),
    ...callbacks,
  });
  const next = useMutation({
    mutationFn: () => nextInRally(roomId, { turn }),
    ...callbacks,
  });

  return (
    <View
      testID="rally-board"
      className="flex-1 gap-2.5 px-3 pb-3 pt-1"
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      <PieceShelf state={state} myUserId={myUserId} partnerName={partnerName} />
      {phase === "reveal" ? (
        <RevealView
          key={turn}
          state={state}
          myUserId={myUserId}
          partnerName={partnerName}
          isSending={next.isPending}
          onNext={() => next.mutate()}
        />
      ) : !isMine ? (
        <WaitView key={turn} state={state} partnerName={partnerName} />
      ) : phase === "act" ? (
        <ActView
          key={turn}
          state={state}
          endsAt={endsAt}
          isSending={act.isPending}
          onAct={(arrows, isTimeUp) => act.mutate({ turn, arrows, isTimeUp })}
        />
      ) : (
        <AttachView
          key={turn}
          state={state}
          isSending={hit.isPending}
          onHit={(offer, order) => hit.mutate({ turn, offer, order })}
        />
      )}
      {phase === "act" && width > 0 && (
        <Ball key={`ball-${turn}`} width={width} isIncoming={isMine} />
      )}
    </View>
  );
}
