import type {
  ChatPartner,
  GameState,
  KarutaCard,
  KarutaReadyRequest,
  KarutaState,
  KarutaTouchRequest,
} from "@ie307/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleQuestionMark, Type, Volume2 } from "lucide-react-native";
import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Vibration, View } from "react-native";

import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ApiError } from "@/lib/api";
import {
  getReadyInKaruta,
  sendKarutaCard,
  touchKarutaCard,
} from "@/lib/games/karuta-api";
import { putGame } from "@/lib/games/room-games";
import { useSocialPresenceStore } from "@/lib/social/social-ws";

import { isAppAway, sayJapanese } from "./call-voice";
import { useKarutaColors } from "./karuta-colors";
import { KarutaHelp } from "./karuta-help";
import { createKarutaSounds } from "./karuta-sounds";
import { Mat, type MatMode } from "./mat";
import { ReaderStrip } from "./reader-strip";
import { toShortName } from "./short-name";
import { StudyPanel } from "./study-panel";
import { useCallVoice } from "./use-call-voice";

const RETRY_MS = 250;
const TOUCH_BUZZ_MS = 22;
const WON_BUZZ = [0, 30, 60, 55];
const WRONG_BUZZ = [0, 120, 60, 120];
const SAY_PAIR_MS = 450;

const isRefused = (error: Error) =>
  error instanceof ApiError && error.status < 500;

type KarutaBoardProps = {
  game: GameState;
  state: KarutaState;
  myUserId: number;
  partner: ChatPartner;
};

export function KarutaBoard({
  game,
  state,
  myUserId,
  partner,
}: KarutaBoardProps) {
  const { t } = useTranslation();
  const colors = useKarutaColors();
  const queryClient = useQueryClient();
  const isOnline = useSocialPresenceStore(({ connected }) => connected);
  const { roomId } = game;
  const { phase, turn, outcome, sending, open } = state;
  const name = toShortName(partner.name);

  const [sounds] = useState(createKarutaSounds);
  const [isWritten, setIsWritten] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [away, setAway] = useState<{ turn: number; cardId: number } | null>(
    null,
  );
  const [passedTurn, setPassedTurn] = useState(0);
  const [look, setLook] = useState<{ key: string; cardId: number } | null>(
    null,
  );
  const [seenIds, setSeenIds] = useState<number[]>([]);
  const [myPairIds] = useState(
    () => new Set(state.study?.map(({ id }) => id) ?? []),
  );
  const [table, setTable] = useState<KarutaCard[]>(state.cards);
  if (phase !== "result" && table !== state.cards) setTable(state.cards);

  const { startedAt, voiceRef, isSounding, writtenText } = useCallVoice(
    roomId,
    state,
    partner.id,
    isWritten,
    state.myTouch !== null || away?.turn === turn || passedTurn === turn,
  );

  useEffect(() => () => sounds.release(), [sounds]);

  const settle = {
    onSuccess: (next: GameState) => putGame(queryClient, next),
    onError: (error: Error) => {
      void queryClient.invalidateQueries({ queryKey: ["roomGames", roomId] });
      if (!isRefused(error)) showErrorToast(t("games.errors.action"));
    },
    networkMode: "always" as const,
  };
  const getReady = useMutation({
    mutationFn: (part: KarutaReadyRequest["phase"]) =>
      getReadyInKaruta(roomId, part),
    ...settle,
  });
  const touch = useMutation({
    mutationFn: (request: KarutaTouchRequest) =>
      touchKarutaCard(roomId, request),
    ...settle,
    onError: (error: Error) => {
      setAway(null);
      setPassedTurn(0);
      settle.onError(error);
    },
    retry: (count, error) => count < 3 && !isRefused(error),
    retryDelay: RETRY_MS,
  });
  const send = useMutation({
    mutationFn: (cardId: number) => sendKarutaCard(roomId, { turn, cardId }),
    ...settle,
  });

  const isAway = away?.turn === turn && !state.nearIds.includes(away.cardId);
  const hasTouched =
    phase === "listen" && (isAway || state.myTouch?.cardId != null);
  const hasPassed =
    phase === "listen" &&
    (passedTurn === turn ||
      (state.myTouch !== null && state.myTouch.cardId === null));

  function touchCard(cardId: number, reactionMs: number) {
    if (hasTouched || hasPassed) return;
    setAway({ turn, cardId });
    Vibration.vibrate(TOUCH_BUZZ_MS);
    sounds.play("slap");
    touch.mutate({ turn, cardId, reactionMs, voice: voiceRef.current });
  }

  function pass() {
    setPassedTurn(turn);
    touch.mutate({
      turn,
      cardId: null,
      reactionMs: 0,
      voice: voiceRef.current,
    });
  }

  const lookKey = `${phase}-${turn}`;
  const isLooking = phase === "memorize" || phase === "shuffle";
  const looked =
    isLooking && look?.key === lookKey
      ? open?.find(({ cardId }) => cardId === look.cardId)
      : undefined;

  function pressCard(cardId: number) {
    if (phase === "send") {
      if (!send.isPending) send.mutate(cardId);
      return;
    }
    const pair = open?.find((one) => one.cardId === cardId);
    if (!pair) return;
    setLook({ key: lookKey, cardId });
    setSeenIds((ids) => (ids.includes(cardId) ? ids : [...ids, cardId]));
    if (!isWritten) {
      sayJapanese(pair.noun + pair.particle + pair.verbReading);
    }
  }

  const announce = useEffectEvent(() => {
    if (isAppAway()) return;
    if (phase === "memorize" || phase === "shuffle") sounds.play("clack");
    if (phase !== "result" || !outcome) return;
    const { takenById, faultIds, situation, pair } = outcome;
    if (faultIds.includes(myUserId)) {
      sounds.play("miss");
      Vibration.vibrate(WRONG_BUZZ);
    } else if (takenById === myUserId) {
      Vibration.vibrate(WON_BUZZ);
    } else if (takenById !== null) {
      sounds.play("slap");
    }
    if (isWritten) return;
    return setTimeout(
      () =>
        sayJapanese(
          situation?.text ?? pair.noun + pair.particle + pair.verbReading,
        ),
      SAY_PAIR_MS,
    );
  });
  useEffect(() => {
    const timer = announce();
    return () => clearTimeout(timer);
  }, [phase, turn]);

  if (phase === "study" && state.study) {
    return (
      <StudyPanel
        roomId={roomId}
        study={state.study}
        sides={state.sides}
        myUserId={myUserId}
        partner={partner}
        isMuted={isWritten}
        isBusy={getReady.isPending}
        onReady={() => getReady.mutate("study")}
      />
    );
  }

  const cards =
    phase === "result"
      ? table.filter(
          ({ id }) =>
            id === outcome?.cardId ||
            state.cards.some((card) => card.id === id),
        )
      : state.cards;
  const canTouch = phase === "listen" && !hasTouched && !hasPassed;
  const canSend = phase === "send" && sending?.playerId === myUserId;
  const mode: MatMode = canTouch
    ? "touch"
    : canSend
      ? "send"
      : isLooking
        ? "look"
        : "off";
  const amReady =
    state.sides.find(({ playerId }) => playerId === myUserId)?.isReady ?? false;
  const newIds =
    phase === "memorize"
      ? (open ?? [])
          .filter(
            ({ id, cardId }) =>
              myPairIds.size > 0 &&
              !myPairIds.has(id) &&
              !seenIds.includes(cardId),
          )
          .map(({ cardId }) => cardId)
      : [];

  return (
    <View testID="karuta-board" className="flex-1">
      {!isOnline && (
        <Text
          testID="karuta-offline"
          accessibilityLiveRegion="assertive"
          maxFontSizeMultiplier={1.4}
          className="px-3 py-1.5 text-center text-[14px] font-extrabold"
          style={{ backgroundColor: colors.crimson, color: colors.onCrimson }}
        >
          {t("games.karuta.offline")}
        </Text>
      )}
      <Mat
        cards={cards}
        myUserId={myUserId}
        partnerName={name}
        mode={mode}
        turn={turn}
        startedAt={startedAt}
        outcome={phase === "result" ? outcome : null}
        arrivedIds={phase === "calm" ? state.arrivedIds : []}
        newIds={newIds}
        nearIds={state.nearIds}
        lookedId={looked?.cardId ?? null}
        away={isAway ? away : null}
        onTouch={touchCard}
        onPress={pressCard}
      >
        <ReaderStrip
          state={state}
          myUserId={myUserId}
          partner={partner}
          looked={looked ?? null}
          isSounding={isSounding}
          isClip={state.call?.clipId != null}
          writtenText={writtenText}
          hasTouched={hasTouched}
          hasPassed={hasPassed}
          isNear={state.nearIds.length > 0}
        />
      </Mat>
      <View
        className="flex-row items-center gap-2 border-t-[5px] px-3 pb-2 pt-2.5"
        style={{ backgroundColor: colors.strip, borderColor: colors.border }}
      >
        <Pressable
          role="switch"
          testID="karuta-written-switch"
          aria-checked={isWritten}
          aria-label={t(`games.karuta.written.${isWritten ? "off" : "on"}`)}
          onPress={() => setIsWritten(!isWritten)}
          className="h-12 w-12 items-center justify-center rounded-full active:opacity-60"
          style={{ backgroundColor: colors.quiet }}
        >
          <Icon
            as={isWritten ? Volume2 : Type}
            size={20}
            color={colors.panelInk}
          />
        </Pressable>
        <View className="flex-1">
          {isLooking ? (
            <Button
              testID="karuta-start"
              className="h-13 sm:h-13"
              disabled={amReady || getReady.isPending}
              onPress={() => getReady.mutate(phase)}
            >
              <Text>
                {amReady
                  ? t("games.karuta.look.waiting", { name })
                  : t("games.karuta.look.ready")}
              </Text>
            </Button>
          ) : (
            <Button
              testID="karuta-pass"
              variant="outline"
              className="h-13 sm:h-13"
              disabled={!canTouch || !(isSounding || writtenText !== null)}
              onPress={pass}
            >
              <Text>{t("games.karuta.listen.pass")}</Text>
            </Button>
          )}
        </View>
        <Pressable
          role="button"
          testID="karuta-help-open"
          aria-label={t("games.karuta.help.open")}
          onPress={() => setIsHelpOpen(true)}
          className="h-12 w-12 items-center justify-center rounded-full active:opacity-60"
          style={{ backgroundColor: colors.quiet }}
        >
          <Icon as={CircleQuestionMark} size={22} color={colors.panelInk} />
        </Pressable>
      </View>
      {isHelpOpen && <KarutaHelp onClose={() => setIsHelpOpen(false)} />}
    </View>
  );
}
