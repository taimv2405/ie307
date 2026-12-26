// Lucian UX/UI Prompt #007 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#007

import {
  MARY_LISTENS,
  type MaryPlaceId,
  type MaryState,
} from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { Image } from "expo-image";
import { Ear, Play, Square, Volume2 } from "lucide-react-native";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, AppState, Pressable, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { guessPlace, takeListen } from "@/lib/mary/mary-api";
import { putMary } from "@/lib/mary/mary-games";
import { playCall, setEarpiece } from "@/lib/mary/mary-sounds";
import { useCallAudio } from "@/lib/mary/use-call-audio";
import { cn } from "@/lib/utils";

import { NightButton } from "./night-button";
import { NightText } from "./night-text";
import { PLACE_PICTURES } from "./place-pictures";

const FIRST_LISTEN_MS = 900;
const BARS = [0.5, 0.9, 0.65, 1, 0.45, 0.8, 0.55] as const;

const sway = {
  "0%": { transform: [{ scaleY: 0.25 }] },
  "50%": { transform: [{ scaleY: 1 }] },
  "100%": { transform: [{ scaleY: 0.25 }] },
};

type ListeningPanelProps = {
  game: MaryState;
  call: NonNullable<MaryState["me"]["call"]>;
  selectedId: MaryPlaceId | null;
  onSelect: (id: MaryPlaceId) => void;
};

export function ListeningPanel({
  game,
  call,
  selectedId,
  onSelect,
}: ListeningPanelProps) {
  const { t } = useTranslation();
  const isStill = useReducedMotion();
  const audio = useCallAudio(game);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoud, setIsLoud] = useState(false);
  const [hasRead, setHasRead] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const hasStartedRef = useRef(false);
  const { haunting, level } = game.me;
  const isEarpiece = call.isRecording && !isLoud;

  const guess = useMutation({
    mutationFn: (placeId: MaryPlaceId) => guessPlace(game, placeId),
    onSuccess: putMary,
    onError: () => showErrorToast(t("games.errors.action")),
  });

  function stop() {
    stopRef.current?.();
    stopRef.current = null;
    setIsPlaying(false);
  }

  const listen = useMutation({
    mutationFn: () => takeListen(game),
    onSuccess: (next) => {
      putMary(next);
      if (!audio.data || AppState.currentState === "background") return;
      const { voice, backgroundUri, writtenLine } = audio.data;
      stopRef.current?.();
      setIsPlaying(true);
      if (writtenLine) setHasRead(true);
      stopRef.current = playCall({
        voice,
        backgroundUri,
        haunting,
        level,
        isEarpiece,
        onEnd: stop,
        onFail: () => {
          stop();
          showErrorToast(t("mary.listening.failed"));
        },
      });
    },
    onError: () => showErrorToast(t("games.errors.action")),
  });

  const start = useEffectEvent(() => {
    if (hasStartedRef.current || call.listensLeft < MARY_LISTENS) return;
    hasStartedRef.current = true;
    listen.mutate();
  });
  const isReady = audio.isSuccess;
  useEffect(() => {
    if (!isReady) return;
    const timer = setTimeout(() => start(), FIRST_LISTEN_MS);
    return () => clearTimeout(timer);
  }, [isReady]);

  const halt = useEffectEvent(stop);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") halt();
    });
    return () => {
      subscription.remove();
      stopRef.current?.();
      void setEarpiece(false).catch(() => undefined);
    };
  }, []);

  const canPlay = isReady && call.listensLeft > 0 && !listen.isPending;
  const holdsPhone = isPlaying && isEarpiece;

  return (
    <View testID="mary-listening" className="gap-3">
      <View className="flex-row items-center gap-3">
        <Pressable
          role="button"
          testID="mary-play"
          aria-label={t(
            isPlaying ? "mary.listening.stop" : "mary.listening.play",
          )}
          disabled={!isPlaying && !canPlay}
          onPress={() => (isPlaying ? stop() : listen.mutate())}
          className={cn(
            "h-16 w-16 items-center justify-center rounded-full bg-primary active:opacity-80",
            !isPlaying && !canPlay && "opacity-45",
          )}
        >
          {audio.isPending || listen.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Icon
              as={isPlaying ? Square : Play}
              size={isPlaying ? 22 : 28}
              className="text-primary-foreground"
            />
          )}
        </Pressable>
        <View className="min-w-0 flex-1">
          <Text role="heading" className="text-base font-black leading-6">
            {t(
              audio.isError
                ? "mary.listening.failed"
                : holdsPhone
                  ? "mary.listening.toEar"
                  : isPlaying
                    ? "mary.listening.playing"
                    : "mary.listening.title",
            )}
          </Text>
          <Text
            testID="mary-listens-left"
            className="text-[13px] leading-[18px] text-muted-foreground"
          >
            {t(
              call.isRecording
                ? "mary.listening.human"
                : "mary.listening.machine",
              { count: call.listensLeft },
            )}
          </Text>
        </View>
        {audio.isError ? (
          <NightButton
            testID="mary-reload"
            variant="outline"
            label={t("sync.error.retry")}
            onPress={() => void audio.refetch()}
          />
        ) : isPlaying && !isStill ? (
          <View className="h-10 flex-row items-center gap-1" aria-hidden>
            {BARS.map((height, bar) => (
              <Animated.View
                key={bar}
                style={{
                  width: 3,
                  height: 36 * height,
                  borderRadius: 2,
                  backgroundColor: "#fff",
                  opacity: 0.75,
                  animationName: sway,
                  animationDuration: 700 + bar * 90,
                  animationDelay: -bar * 130,
                  animationIterationCount: "infinite",
                  animationTimingFunction: "ease-in-out",
                }}
              />
            ))}
          </View>
        ) : null}
        {call.isRecording && !audio.isError && (
          <Pressable
            role="switch"
            testID="mary-loudspeaker"
            aria-label={t("mary.listening.loudspeaker")}
            aria-checked={isLoud}
            onPress={() => {
              setIsLoud(!isLoud);
              if (isPlaying) void setEarpiece(isLoud).catch(() => undefined);
            }}
            className={cn(
              "h-12 w-12 items-center justify-center rounded-full active:opacity-70",
              isLoud ? "bg-foreground" : "bg-white/10",
            )}
          >
            <Icon
              as={isLoud ? Volume2 : Ear}
              size={20}
              className={isLoud ? "text-background" : "text-foreground"}
            />
          </Pressable>
        )}
      </View>

      {audio.data?.writtenLine && (
        <View className="rounded-2xl bg-white/10 px-4 py-3">
          <Text className="text-xs leading-4 text-muted-foreground">
            {t("mary.listening.noVoice")}
          </Text>
          <NightText
            testID="mary-written-line"
            className="mt-1 text-lg leading-7"
          >
            {hasRead ? audio.data.writtenLine : "…"}
          </NightText>
        </View>
      )}

      <View
        role="radiogroup"
        aria-label={t("mary.listening.where")}
        className={cn("flex-row gap-2", holdsPhone && "opacity-40")}
        style={{ pointerEvents: holdsPhone ? "none" : "auto" }}
      >
        {call.candidateIds.map((id, index) => (
          <Pressable
            key={id}
            role="radio"
            testID={`mary-candidate-${index + 1}`}
            aria-checked={selectedId === id}
            aria-label={t(`mary.pictures.${id}`)}
            onPress={() => onSelect(id)}
            className={cn(
              "h-24 min-w-0 flex-1 items-center justify-center rounded-3xl border-2 active:opacity-70",
              selectedId === id
                ? "border-warm bg-white/20"
                : "border-outline bg-card",
            )}
          >
            <Image
              source={PLACE_PICTURES[id]}
              style={{ width: 64, height: 64 }}
              contentFit="contain"
              accessible={false}
            />
          </Pressable>
        ))}
      </View>
      <NightButton
        testID="mary-guess"
        label={t(
          selectedId ? "mary.listening.confirm" : "mary.listening.where",
        )}
        disabled={!selectedId || holdsPhone}
        isBusy={guess.isPending}
        onPress={() => {
          if (!selectedId) return;
          stop();
          guess.mutate(selectedId);
        }}
      />
    </View>
  );
}
