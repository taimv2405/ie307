import {
  type GameState,
  HUNT_OBJECTS,
  type HuntObjectId,
  type HuntState,
} from "@ie307/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Eye,
  SkipForward,
  Volume2,
  X as Cross,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { sendHuntPhoto, skipInGame } from "@/lib/games/games-api";
import { putGame } from "@/lib/games/room-games";
import { useSecondsLeft } from "@/lib/games/use-seconds-left";
import { toAppLanguage } from "@/lib/i18n";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { LazyHuntCamera } from "./lazy-hunt-camera";

/** Until then, knowing the word is a head start. */
const MEANING_AFTER_SECONDS = 20;
const MAX_SEEN = 3;

const popIn = {
  from: { opacity: 0, transform: [{ scale: 0.85 }, { translateY: 14 }] },
  to: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }] },
};

type HuntBoardProps = {
  game: GameState;
  state: HuntState;
  endsAt: number | null;
  myUserId: number;
  partnerName: string;
};

export function HuntBoard({
  game,
  state,
  endsAt,
  myUserId,
  partnerName,
}: HuntBoardProps) {
  const { t, i18n } = useTranslation();
  const ms = useMotionMs();
  const queryClient = useQueryClient();
  const pronounce = usePronunciation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const secondsLeft = useSecondsLeft(endsAt);
  const { roomId } = game;
  const { round, phase, targetId, foundById, skippedByIds } = state;
  const target = HUNT_OBJECTS[targetId];
  const isReveal = phase === "reveal";

  const [lastSeen, setLastSeen] = useState<{
    round: number;
    ids: HuntObjectId[];
  } | null>(null);
  const seen = lastSeen?.round === round && !isReveal ? lastSeen.ids : null;

  const meaningIn =
    game.turnMs === null || secondsLeft === null
      ? 0
      : Math.max(0, secondsLeft - (game.turnMs / 1000 - MEANING_AFTER_SECONDS));
  const showsMeaning = isReveal || meaningIn === 0;

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["roomGames", roomId] });
  }

  const check = useMutation({
    mutationFn: (uri: string) => sendHuntPhoto(roomId, round, uri),
    onSuccess: ({ found, seenIds, game: next }) => {
      putGame(queryClient, next);
      if (!found) setLastSeen({ round, ids: seenIds.slice(0, MAX_SEEN) });
    },
    onError: () => {
      refresh();
      showErrorToast(t("games.errors.photo"));
    },
  });
  const skip = useMutation({
    mutationFn: () => skipInGame(roomId),
    onSuccess: (next) => putGame(queryClient, next),
    onError: refresh,
  });

  const iSkipped = skippedByIds.includes(myUserId);
  const partnerSkipped = skippedByIds.some((id) => id !== myUserId);

  return (
    <View className="flex-1 gap-3 px-3 pb-3 pt-3">
      <Animated.View
        key={targetId}
        style={{
          animationName: popIn,
          animationDuration: ms(520),
          animationTimingFunction: LUCIAN_SPRING,
          animationFillMode: "both",
        }}
      >
        <View className="flex-row items-center gap-3 rounded-3xl border-2 border-outline bg-card px-4 py-3">
          <View className="min-w-0 flex-1" accessibilityLiveRegion="polite">
            <Text className="text-xs font-extrabold text-muted-foreground">
              {t("games.hunt.find")}
            </Text>
            <Text
              testID="hunt-target"
              className="text-2xl font-black leading-9"
            >
              {target.word}
              {target.reading !== target.word && (
                <Text className="text-base font-bold text-muted-foreground">
                  {`  ${target.reading}`}
                </Text>
              )}
            </Text>
            <Text
              testID="hunt-meaning"
              className={cn(
                "text-[13px] font-bold",
                showsMeaning ? "text-primary" : "text-muted-foreground",
              )}
            >
              {showsMeaning
                ? target[language]
                : t("games.hunt.meaningIn", { seconds: meaningIn })}
            </Text>
          </View>
          <Pressable
            role="button"
            aria-label={t("games.listen", { word: target.word })}
            onPress={() => void pronounce(target.word)}
            className="h-12 w-12 items-center justify-center rounded-full bg-primary-container active:opacity-70"
          >
            <Icon
              as={Volume2}
              size={22}
              className="text-primary-container-foreground"
            />
          </Pressable>
        </View>
      </Animated.View>

      <View className="flex-1 overflow-hidden rounded-3xl bg-black">
        <LazyHuntCamera
          isPaused={isReveal}
          isChecking={check.isPending}
          onPhoto={(uri) => {
            setLastSeen(null);
            check.mutate(uri);
          }}
          onFailed={() => showErrorToast(t("games.errors.photo"))}
        />

        {seen && (
          <View
            testID="hunt-seen"
            accessibilityLiveRegion="polite"
            style={{ pointerEvents: "none" }}
            className="absolute inset-x-3 top-3 gap-1 rounded-2xl bg-black/70 px-3.5 py-2.5"
          >
            <View className="flex-row items-center gap-2">
              <Icon as={Eye} size={16} className="text-white" />
              <Text className="flex-1 text-[13px] font-extrabold text-white">
                {t(
                  seen.length > 0 ? "games.hunt.saw" : "games.hunt.sawNothing",
                )}
              </Text>
            </View>
            {seen.map((id) => (
              <Text key={id} className="text-[13px] font-bold text-white">
                {`${HUNT_OBJECTS[id].word} (${HUNT_OBJECTS[id].reading}) · ${HUNT_OBJECTS[id][language]}`}
              </Text>
            ))}
          </View>
        )}

        {isReveal && (
          <View className="absolute inset-0 items-center justify-center bg-black/60 px-6">
            <Animated.View
              style={{
                animationName: popIn,
                animationDuration: ms(520),
                animationTimingFunction: LUCIAN_SPRING,
                animationFillMode: "both",
              }}
            >
              <View
                testID="hunt-reveal"
                accessibilityLiveRegion="assertive"
                className="items-center gap-2 rounded-3xl bg-card px-8 py-6"
              >
                <View
                  className={cn(
                    "h-14 w-14 items-center justify-center rounded-full",
                    foundById === null ? "bg-muted" : "bg-success-container",
                  )}
                >
                  <Icon
                    as={foundById === null ? Cross : Check}
                    size={28}
                    strokeWidth={3}
                    className={
                      foundById === null
                        ? "text-muted-foreground"
                        : "text-success"
                    }
                  />
                </View>
                <Text className="text-center text-xl font-black">
                  {foundById === null
                    ? t("games.hunt.nobody")
                    : foundById === myUserId
                      ? t("games.hunt.youFound")
                      : t("games.hunt.theyFound", { name: partnerName })}
                </Text>
                <Text className="text-center text-muted-foreground">
                  {`${target.word} (${target.reading}) · ${target[language]}`}
                </Text>
              </View>
            </Animated.View>
          </View>
        )}
      </View>

      <Pressable
        role="button"
        testID="hunt-skip"
        disabled={isReveal || iSkipped || skip.isPending}
        onPress={() => skip.mutate()}
        className={cn(
          "h-12 flex-row items-center justify-center gap-2 rounded-2xl bg-muted active:opacity-70",
          (isReveal || iSkipped) && "opacity-50",
        )}
      >
        <Icon as={SkipForward} size={17} className="text-primary" />
        <Text className="text-[13px] font-extrabold">
          {iSkipped
            ? t("games.hunt.skipWaiting", { name: partnerName })
            : partnerSkipped
              ? t("games.hunt.skipToo", { name: partnerName })
              : t("games.hunt.skip")}
        </Text>
      </Pressable>
    </View>
  );
}
