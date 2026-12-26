import type {
  GameState,
  StonesState,
  TurnStoneRequest,
} from "@ie307/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleQuestionMark, X } from "lucide-react-native";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import Animated from "react-native-reanimated";

import { Illustration } from "@/components/illustration";
import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { hasVoice, usePronunciation } from "@/hooks/use-pronunciation";
import { ApiError } from "@/lib/api";
import { putGame } from "@/lib/games/room-games";
import {
  answerFinalWord,
  continueStones,
  endStonesTurn,
  openColumn,
  turnStone,
} from "@/lib/games/stones-api";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { AnswerPad } from "./answer-pad";
import { DuskScene } from "./dusk-scene";
import { FinalPanel } from "./final-panel";
import { LawCard } from "./law-card";
import { LockWord } from "./lock-word";
import { PadButton } from "./pad-button";
import { StoneSlab } from "./stone-slab";
import { useStonesColors } from "./stones-colors";
import { StonesHelp } from "./stones-help";
import { useMoveText } from "./use-move-text";

const riseIn = {
  from: { opacity: 0, transform: [{ translateY: 28 }, { scale: 0.96 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

const FLIP_PAUSE_MS = 1_100;

type StonesBoardProps = {
  game: GameState;
  state: StonesState;
  myUserId: number;
  partnerName: string;
};

export function StonesBoard({
  game,
  state,
  myUserId,
  partnerName,
}: StonesBoardProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const colors = useStonesColors();
  const queryClient = useQueryClient();
  const pronounce = usePronunciation();
  const { roomId } = game;
  const { phase, turn, turnId, hasTurned, lastTurnsLeft, columns } = state;
  const { lastMove, revealed, readyIds } = state;

  const [picked, setPicked] = useState<{ turn: number; column: number } | null>(
    null,
  );
  const [explained, setExplained] = useState<number | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const isFinal = phase === "final" || phase === "closing";
  const isReveal = phase === "reveal";
  const isMyTurn = phase === "dig" && turnId === myUserId;
  const isLastTurn = lastTurnsLeft !== null;
  const mayGuess = isMyTurn && (hasTurned || isLastTurn);
  const pickedColumn =
    mayGuess && picked?.turn === turn ? columns[picked.column] : null;
  const moveText = useMoveText(state, myUserId, partnerName);

  const settle = {
    onSuccess: (next: GameState) => putGame(queryClient, next),
    onError: (error: Error) => {
      void queryClient.invalidateQueries({ queryKey: ["roomGames", roomId] });
      if (!(error instanceof ApiError && error.status === 409)) {
        showErrorToast(t("games.errors.action"));
      }
    },
  };
  const dig = useMutation({
    mutationFn: (request: TurnStoneRequest) => turnStone(roomId, request),
    ...settle,
  });
  const read = useMutation({
    mutationFn: (request: { column: number; answers: string[] }) =>
      openColumn(roomId, { turn, ...request }),
    ...settle,
  });
  const endTurn = useMutation({
    mutationFn: () => endStonesTurn(roomId, turn),
    ...settle,
  });
  const goOn = useMutation({
    mutationFn: () => continueStones(roomId, turn),
    ...settle,
  });
  const answerFinal = useMutation({
    mutationFn: (request: { index: number; answers: string[] }) =>
      answerFinalWord(roomId, request),
    ...settle,
  });

  const turned = lastMove?.turned;
  const heard = isReveal
    ? revealed.map((column) => columns[column].word).join("、")
    : turned
      ? columns[turned.column].stones[turned.stone].reading
      : null;
  const heardKey = isReveal
    ? `open-${revealed.join()}`
    : turned
      ? `stone-${turned.column}-${turned.stone}`
      : "nothing";
  const spokenRef = useRef<string[] | null>(null);
  const speak = useEffectEvent(async () => {
    const hasJapanese = await hasVoice("ja").catch(() => false);
    if (heard && hasJapanese) void pronounce(heard);
  });
  useEffect(() => {
    const spoken = spokenRef.current;
    spokenRef.current = [...(spoken ?? []), heardKey];
    if (spoken && !spoken.includes(heardKey)) void speak();
  }, [heardKey]);

  const [flippedTurn, setFlippedTurn] = useState<number | null>(null);
  const flipPause = ms(FLIP_PAUSE_MS);
  useEffect(() => {
    if (!isReveal) return;
    const timer = setTimeout(() => setFlippedTurn(turn), flipPause);
    return () => clearTimeout(timer);
  }, [isReveal, turn, flipPause]);

  const shownLaws = isReveal
    ? flippedTurn === turn
      ? revealed
      : []
    : explained !== null && columns[explained].opened
      ? [explained]
      : [];
  const isWaiting = readyIds.includes(myUserId);

  const prompt = isReveal
    ? t("games.stones.turn.reveal")
    : isMyTurn
      ? isLastTurn
        ? t("games.stones.turn.last")
        : hasTurned
          ? t("games.stones.turn.guess")
          : t("games.stones.turn.dig")
      : isLastTurn
        ? t("games.stones.turn.theirLast", { name: partnerName })
        : hasTurned
          ? t("games.stones.turn.theirGuess", { name: partnerName })
          : t("games.stones.turn.theirDig", { name: partnerName });

  return (
    <View testID="stones-board" className="flex-1">
      <DuskScene />
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow gap-2 px-3 pb-2.5 pt-2.5"
        showsVerticalScrollIndicator={false}
      >
        {!pickedColumn && !isFinal && (
          <View
            className="min-h-[46px] flex-row items-center gap-2 rounded-2xl border pl-3.5 pr-1"
            style={{
              backgroundColor: colors.panel,
              borderColor: colors.panelEdge,
            }}
          >
            <View
              className="min-w-0 flex-1 py-1"
              accessibilityLiveRegion="polite"
            >
              <Text
                testID="stones-move"
                maxFontSizeMultiplier={1.4}
                className="text-[13.5px] font-extrabold leading-[19px]"
                style={{ color: colors.ink }}
              >
                {moveText}
              </Text>
            </View>
            <Pressable
              role="button"
              testID="stones-help-open"
              aria-label={t("games.stones.help.open")}
              onPress={() => setIsHelpOpen(true)}
              className="h-11 w-11 items-center justify-center rounded-full active:opacity-60"
            >
              <Icon as={CircleQuestionMark} size={22} color={colors.reading} />
            </Pressable>
          </View>
        )}
        <View className="grow flex-row gap-2">
          {columns.map((column, index) => (
            <View key={column.word} className="flex-1 gap-1.5">
              <View className="grow justify-end gap-1">
                {column.stones.map((stone, at) => (
                  <StoneSlab
                    key={stone.kanji}
                    testID={`stone-${index}-${at}`}
                    stone={stone}
                    index={index * 2 + at}
                    isFalse={column.opened?.falseLaw.stone === at}
                    isLatest={
                      turned?.column === index &&
                      turned.stone === at &&
                      !column.opened
                    }
                    canTurn={isMyTurn && !hasTurned && !isLastTurn}
                    isPending={
                      dig.isPending &&
                      dig.variables.column === index &&
                      dig.variables.stone === at
                    }
                    onPress={() => {
                      if (stone.reading) {
                        void pronounce(stone.reading);
                      } else if (!dig.isPending) {
                        dig.mutate({ turn, column: index, stone: at });
                      }
                    }}
                  />
                ))}
              </View>
              <LockWord
                testID={`lock-${index}`}
                column={column}
                reward={
                  1 +
                  column.stones.filter(({ reading }) => reading === null).length
                }
                myUserId={myUserId}
                partnerName={partnerName}
                canRead={mayGuess && !column.blockedIds.includes(myUserId)}
                isGlowing={
                  pickedColumn
                    ? pickedColumn === column
                    : mayGuess && !column.blockedIds.includes(myUserId)
                }
                isCompact={isFinal}
                onPress={() => {
                  if (column.opened) setExplained(index);
                  else setPicked({ turn, column: index });
                }}
              />
            </View>
          ))}
        </View>
      </ScrollView>

      <View
        className="rounded-t-[26px] border-t-2 px-3.5 pb-3 pt-3"
        style={{ backgroundColor: colors.panel, borderColor: colors.panelEdge }}
      >
        {isFinal ? (
          <FinalPanel
            roomId={roomId}
            state={state}
            partnerName={partnerName}
            isBusy={answerFinal.isPending}
            onAnswer={(index, answers) =>
              answerFinal.mutate({ index, answers })
            }
          />
        ) : pickedColumn ? (
          <View className="gap-2">
            <View className="flex-row items-center gap-2">
              <View className="min-w-0 flex-1">
                <Text
                  testID="stones-picked"
                  maxFontSizeMultiplier={1.3}
                  className="text-[15px] font-black leading-[21px]"
                  style={{ color: colors.ink }}
                >
                  {`${t("games.stones.answer.title")} ${pickedColumn.word}`}
                </Text>
                <Text
                  maxFontSizeMultiplier={1.3}
                  className="text-[12px] font-bold leading-[17px]"
                  style={{ color: colors.inkSoft }}
                >
                  {t("games.stones.answer.risk", {
                    name: partnerName,
                    points:
                      1 +
                      pickedColumn.stones.filter(
                        ({ reading }) => reading === null,
                      ).length,
                  })}
                </Text>
              </View>
              <Pressable
                role="button"
                testID="stones-close-pad"
                aria-label={t("games.stones.answer.close")}
                disabled={read.isPending}
                onPress={() => setPicked(null)}
                className="h-10 w-10 items-center justify-center rounded-full active:opacity-60"
                style={{ backgroundColor: colors.slot }}
              >
                <Icon as={X} size={18} color={colors.ink} />
              </Pressable>
            </View>
            <AnswerPad
              key={pickedColumn.word}
              roomId={roomId}
              puzzle={pickedColumn}
              isBusy={read.isPending}
              onAnswer={(answers) => {
                if (picked) read.mutate({ column: picked.column, answers });
              }}
            />
          </View>
        ) : (
          <View className="min-h-13 flex-row items-center gap-3">
            {isMyTurn && <Illustration name="pick" size={38} />}
            <Text
              testID="stones-prompt"
              accessibilityLiveRegion="polite"
              maxFontSizeMultiplier={1.4}
              className="min-w-0 flex-1 text-[15px] font-black leading-[21px]"
              style={{ color: isMyTurn ? colors.ink : colors.inkSoft }}
            >
              {prompt}
            </Text>
            {mayGuess && (
              <PadButton
                testID="stones-end-turn"
                className="max-w-[46%]"
                variant="quiet"
                label={t(
                  isLastTurn
                    ? "games.stones.turn.skip"
                    : "games.stones.turn.end",
                )}
                isBusy={endTurn.isPending}
                onPress={() => endTurn.mutate()}
              />
            )}
          </View>
        )}
      </View>

      {shownLaws.length > 0 && (
        <View
          testID="stones-laws"
          className="absolute inset-0 justify-center bg-black/55"
        >
          <ScrollView
            className="flex-1"
            contentContainerClassName="grow justify-center gap-3 p-3.5"
          >
            {shownLaws.map((index) => (
              <Animated.View
                key={index}
                style={{
                  opacity: ms(1) > 0 ? 0 : 1,
                  animationName: riseIn,
                  animationDuration: ms(520),
                  animationTimingFunction: LUCIAN_SPRING,
                  animationFillMode: "both",
                }}
              >
                <LawCard
                  column={columns[index]}
                  myUserId={myUserId}
                  partnerName={partnerName}
                />
              </Animated.View>
            ))}
          </ScrollView>
          <View
            className="rounded-t-[26px] border-t-2 px-3.5 pb-3 pt-3"
            style={{
              backgroundColor: colors.panel,
              borderColor: colors.panelEdge,
            }}
          >
            {isReveal ? (
              <PadButton
                testID="stones-continue"
                label={
                  isWaiting
                    ? t("games.stones.law.waiting", { name: partnerName })
                    : t("games.stones.law.continue")
                }
                isBusy={goOn.isPending}
                disabled={isWaiting}
                onPress={() => goOn.mutate()}
              />
            ) : (
              <PadButton
                testID="stones-close-laws"
                label={t("games.stones.law.close")}
                onPress={() => setExplained(null)}
              />
            )}
          </View>
        </View>
      )}
      {isHelpOpen && <StonesHelp onClose={() => setIsHelpOpen(false)} />}
    </View>
  );
}
