import type {
  GameState,
  ShiritoriHintResponse,
  ShiritoriState,
  ShiritoriWord,
} from "@ie307/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Lightbulb, SkipForward, Volume2 } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";
import Animated from "react-native-reanimated";

import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { askForHint, sayWord, skipInGame } from "@/lib/games/games-api";
import { putGame } from "@/lib/games/room-games";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { WordInput } from "./word-input";

const popIn = {
  from: { opacity: 0, transform: [{ translateY: 18 }, { scale: 0.85 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

type ShiritoriBoardProps = {
  game: GameState;
  state: ShiritoriState;
  myUserId: number;
  partnerName: string;
};

export function ShiritoriBoard({
  game,
  state,
  myUserId,
  partnerName,
}: ShiritoriBoardProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const queryClient = useQueryClient();
  const pronounce = usePronunciation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { roomId } = game;
  const isMyTurn = state.turnId === myUserId;
  const hintsLeft = game.players.find(({ id }) => id === myUserId)?.hints ?? 0;

  // Both only make sense for the turn they came up in.
  const turnKey = `${state.words.length}-${state.turnId}-${state.nextKana}`;
  const [problem, setProblem] = useState<{ turn: string; text: string } | null>(
    null,
  );
  const [hint, setHint] = useState<
    | (Pick<ShiritoriHintResponse, "pattern" | "meaning"> & { turn: string })
    | null
  >(null);

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["roomGames", roomId] });
  }

  const say = useMutation({
    mutationFn: (candidates: string[]) => sayWord(roomId, candidates),
    onSuccess: ({ problem: reason, word, game: next }) => {
      putGame(queryClient, next);
      setProblem(
        reason && {
          turn: turnKey,
          text: t(`games.shiritori.problems.${reason}`, {
            word,
            kana: state.nextKana,
          }),
        },
      );
    },
    onError: () => {
      refresh();
      showErrorToast(t("games.errors.action"));
    },
  });
  const pass = useMutation({
    mutationFn: () => skipInGame(roomId),
    onSuccess: (next) => putGame(queryClient, next),
    onError: refresh,
  });
  const askHint = useMutation({
    mutationFn: () => askForHint(roomId),
    onSuccess: ({ pattern, meaning, game: next }) => {
      putGame(queryClient, next);
      setHint({ turn: turnKey, pattern, meaning });
    },
    onError: refresh,
  });

  const { lastMiss } = state;
  const shownHint = hint?.turn === turnKey ? hint : null;
  const shownProblem = problem?.turn === turnKey ? problem.text : null;

  return (
    <View className="flex-1">
      <ScrollView
        ref={scrollRef}
        testID="shiritori-words"
        className="flex-1"
        contentContainerClassName="grow justify-end gap-2.5 px-4 py-4"
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({ animated: true })
        }
        onLayout={() => scrollRef.current?.scrollToEnd({ animated: false })}
      >
        {state.words.length === 0 && (
          <Text className="mb-auto px-6 pt-4 text-center text-[13px] leading-5 text-muted-foreground">
            {t("games.shiritori.start")}
          </Text>
        )}
        {state.words.map((word, index) => (
          <WordBubble
            key={index}
            word={word}
            isMine={word.playerId === myUserId}
            onListen={() => void pronounce(word.word)}
          />
        ))}
        {lastMiss && (
          <Text
            testID="shiritori-miss"
            className="self-center rounded-full bg-destructive-container px-3.5 py-1.5 text-center text-xs font-extrabold text-destructive"
          >
            {t(`games.shiritori.miss.${lastMiss.reason}`, {
              name:
                lastMiss.playerId === myUserId
                  ? t("social.chat.you")
                  : partnerName,
              word: lastMiss.word,
            })}
          </Text>
        )}
      </ScrollView>

      <View className="gap-3 border-t border-border bg-card px-4 pb-3 pt-3.5">
        <View className="flex-row items-center gap-3.5">
          <Animated.View
            key={turnKey}
            style={{
              animationName: popIn,
              animationDuration: ms(480),
              animationTimingFunction: LUCIAN_SPRING,
              animationFillMode: "both",
            }}
          >
            <View
              className={cn(
                "h-16 w-16 items-center justify-center rounded-2xl border-b-4",
                isMyTurn
                  ? "border-primary-edge bg-primary"
                  : "border-outline bg-muted",
              )}
            >
              <Text
                testID="next-kana"
                allowFontScaling={false}
                className={cn(
                  "text-[34px] font-black leading-[46px]",
                  isMyTurn
                    ? "text-primary-foreground"
                    : "text-muted-foreground",
                )}
              >
                {state.nextKana}
              </Text>
            </View>
          </Animated.View>
          <View className="min-w-0 flex-1" accessibilityLiveRegion="polite">
            <Text testID="shiritori-turn" className="text-base font-black">
              {isMyTurn
                ? t("games.shiritori.yourTurn", { kana: state.nextKana })
                : t("games.shiritori.theirTurn", { name: partnerName })}
            </Text>
            {shownProblem && (
              <Text
                testID="shiritori-problem"
                className="text-[13px] font-bold leading-[18px] text-destructive"
              >
                {shownProblem}
              </Text>
            )}
            {shownHint && (
              <Text
                testID="shiritori-hint"
                className="text-[13px] font-bold leading-[18px] text-warm"
              >
                {`${shownHint.pattern} · ${shownHint.meaning}`}
              </Text>
            )}
            {!shownProblem && !shownHint && (
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                {t("games.shiritori.reminder")}
              </Text>
            )}
          </View>
        </View>

        <WordInput
          isMyTurn={isMyTurn}
          isBusy={say.isPending}
          onSay={(candidates) => say.mutate(candidates)}
        />

        <View className="flex-row gap-2">
          <SmallAction
            testID="shiritori-ask-hint"
            icon={Lightbulb}
            label={t("games.shiritori.hint", { count: hintsLeft })}
            disabled={
              !isMyTurn || hintsLeft === 0 || askHint.isPending || !!shownHint
            }
            onPress={() => askHint.mutate()}
          />
          <SmallAction
            testID="shiritori-pass"
            icon={SkipForward}
            label={t("games.shiritori.pass")}
            disabled={!isMyTurn || pass.isPending}
            onPress={() => pass.mutate()}
          />
        </View>
      </View>
    </View>
  );
}

type SmallActionProps = {
  testID: string;
  icon: typeof Lightbulb;
  label: string;
  disabled: boolean;
  onPress: () => void;
};

function SmallAction({
  testID,
  icon,
  label,
  disabled,
  onPress,
}: SmallActionProps) {
  return (
    <Pressable
      role="button"
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      className={cn(
        "h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-muted px-2 active:opacity-70",
        disabled && "opacity-45",
      )}
    >
      <Icon as={icon} size={16} className="text-primary" />
      <Text numberOfLines={1} className="shrink text-[13px] font-extrabold">
        {label}
      </Text>
    </Pressable>
  );
}

type WordBubbleProps = {
  word: ShiritoriWord;
  isMine: boolean;
  onListen: () => void;
};

function WordBubble({ word, isMine, onListen }: WordBubbleProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  // The kana the next word had to start with.
  const [body, end] = splitEnd(word.reading);
  const quiet = isMine ? "text-primary-foreground/80" : "text-muted-foreground";

  return (
    <Animated.View
      style={{
        maxWidth: "80%",
        alignSelf: isMine ? "flex-end" : "flex-start",
        animationName: popIn,
        animationDuration: ms(420),
        animationTimingFunction: LUCIAN_SPRING,
        animationFillMode: "both",
      }}
    >
      <Pressable
        role="button"
        aria-label={t("games.listen", { word: word.word })}
        onPress={onListen}
        className={cn(
          "flex-row items-center gap-3 rounded-[20px] px-4 py-2.5 active:opacity-80",
          isMine
            ? "rounded-br-[6px] bg-primary"
            : "rounded-bl-[6px] border border-outline bg-card",
        )}
      >
        <View className="shrink">
          <Text
            className={cn(
              "text-lg font-black leading-7",
              isMine ? "text-primary-foreground" : "text-card-foreground",
            )}
          >
            {word.word}
          </Text>
          <Text className={cn("text-[13px] font-bold", quiet)}>
            {body}
            <Text
              className={cn(
                "text-[13px] font-black underline",
                isMine ? "text-primary-foreground" : "text-primary",
              )}
            >
              {end}
            </Text>
          </Text>
          <Text numberOfLines={2} className={cn("text-xs", quiet)}>
            {word.meaning}
          </Text>
        </View>
        <Icon as={Volume2} size={16} className={quiet} />
      </Pressable>
    </Animated.View>
  );
}

function splitEnd(reading: string): [string, string] {
  // A long vowel mark belongs to the kana before it.
  const end = /.ー*$/.exec(reading)?.[0] ?? "";
  return [reading.slice(0, reading.length - end.length), end];
}
